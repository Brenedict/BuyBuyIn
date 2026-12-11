import { apiFetch } from "../api/httpClient";
import OfflineStore from "../api/offlineStore";
import { getDb } from "./db";
import type { OfflineTransactionPayload, OutboxRecord, OutboxStatus } from "./types";

const SYNC_ROUTE = "/transaction/sync";
let syncInFlight: Promise<SyncResult> | null = null;

export type SyncResult = {
    synced: number;
    conflicts: number;
    failed: number;
    skipped: boolean;
};

const nowIso = () => new Date().toISOString();

function normalizeOutboxRecord(row: Record<string, unknown>): OutboxRecord {
    return {
        id: String(row.id),
        payload_json: String(row.payload_json),
        created_at: String(row.created_at),
        status: (row.status as OutboxStatus) ?? "pending",
        error_message: (row.error_message as string | null) ?? null,
        server_transaction_id:
            typeof row.server_transaction_id === "number" ? row.server_transaction_id : row.server_transaction_id == null ? null : Number(row.server_transaction_id),
    };
}

async function listOutbox(status?: OutboxStatus): Promise<OutboxRecord[]> {
    const db = await getDb();

    if (db.kind === "sqlite") {
        const rows = status
            ? db.selectObjects<Record<string, unknown>>("SELECT * FROM outbox_transactions WHERE status = ? ORDER BY created_at ASC", [status])
            : db.selectObjects<Record<string, unknown>>("SELECT * FROM outbox_transactions ORDER BY created_at ASC");
        return rows.map(normalizeOutboxRecord);
    }

    const rows = await db.getAll<Record<string, unknown>>("outbox_transactions");
    const normalized = rows.map(normalizeOutboxRecord);
    const filtered = status ? normalized.filter((row) => row.status === status) : normalized;
    return filtered.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

async function updateOutboxRecord(
    id: string,
    patch: Partial<Pick<OutboxRecord, "status" | "error_message" | "server_transaction_id">>
): Promise<void> {
    const db = await getDb();

    if (db.kind === "sqlite") {
        const existing = db.selectObjects<Record<string, unknown>>("SELECT * FROM outbox_transactions WHERE id = ? LIMIT 1", [id])[0];
        if (!existing) return;
        const current = normalizeOutboxRecord(existing);
        const next: OutboxRecord = { ...current, ...patch };
        db.run(
            `UPDATE outbox_transactions
             SET status = ?, error_message = ?, server_transaction_id = ?
             WHERE id = ?`,
            [next.status, next.error_message, next.server_transaction_id, id]
        );
        return;
    }

    const existing = await db.get<Record<string, unknown>>("outbox_transactions", id);
    if (!existing) return;
    const current = normalizeOutboxRecord(existing);
    await db.put("outbox_transactions", { ...current, ...patch } as unknown as Record<string, unknown>);
}

export async function refreshPendingCount(): Promise<number> {
    try {
        const pending = await listOutbox("pending");
        const errors = await listOutbox("error");
        const count = pending.length + errors.length; // errors are retryable
        OfflineStore.setPendingCount(count);
        return count;
    } catch {
        return 0;
    }
}

export async function enqueueOfflineTransaction(payload: OfflineTransactionPayload): Promise<OutboxRecord> {
    const db = await getDb();
    const record: OutboxRecord = {
        id: payload.idempotencyKey,
        payload_json: JSON.stringify(payload),
        created_at: nowIso(),
        status: "pending",
        error_message: null,
        server_transaction_id: null,
    };

    if (db.kind === "sqlite") {
        db.run(
            `INSERT OR REPLACE INTO outbox_transactions (id, payload_json, created_at, status, error_message, server_transaction_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                record.id,
                record.payload_json,
                record.created_at,
                record.status,
                record.error_message,
                record.server_transaction_id,
            ]
        );
    } else {
        await db.put("outbox_transactions", record as unknown as Record<string, unknown>);
    }

    await refreshPendingCount();
    return record;
}

export async function getPendingOutbox(): Promise<OutboxRecord[]> {
    const [pending, errors] = await Promise.all([listOutbox("pending"), listOutbox("error")]);
    return [...pending, ...errors].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function markSynced(id: string, serverTransactionId?: number | null): Promise<void> {
    await updateOutboxRecord(id, {
        status: "synced",
        error_message: null,
        server_transaction_id: serverTransactionId ?? null,
    });
    await refreshPendingCount();
}

export async function markConflict(id: string, message: string): Promise<void> {
    await updateOutboxRecord(id, { status: "conflict", error_message: message });
    await refreshPendingCount();
}

export async function markError(id: string, message: string): Promise<void> {
    await updateOutboxRecord(id, { status: "error", error_message: message });
    await refreshPendingCount();
}

type SyncResponseItem = {
    idempotencyKey?: string;
    status?: string;
    transactionId?: number;
    message?: string;
};

type SyncResponse = {
    results?: SyncResponseItem[];
};

function getStatusFromResult(result: SyncResponseItem): OutboxStatus {
    const status = (result.status ?? "").toLowerCase();
    if (status === "synced" || status === "ok" || status === "created" || status === "duplicate") return "synced";
    if (status === "conflict" || status === "duplicate_conflict") return "conflict";
    return "error";
}

export async function syncOutbox(): Promise<SyncResult> {
    if (syncInFlight) return syncInFlight;

    syncInFlight = (async (): Promise<SyncResult> => {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
            return { synced: 0, conflicts: 0, failed: 0, skipped: true };
        }

        const pending = await getPendingOutbox();
        if (pending.length === 0) {
            OfflineStore.markSynced();
            return { synced: 0, conflicts: 0, failed: 0, skipped: false };
        }

        const transactions = pending.map((record) => {
            try {
                return JSON.parse(record.payload_json) as OfflineTransactionPayload;
            } catch {
                return null;
            }
        });

        // Mark malformed records as conflict so they don't block the queue forever.
        for (let i = 0; i < pending.length; i++) {
            if (!transactions[i]) {
                await markConflict(pending[i].id, "Invalid outbox payload JSON");
            }
        }

        const validRecords = pending.filter((_, i) => transactions[i] !== null);
        const validTransactions = transactions.filter((t): t is OfflineTransactionPayload => t !== null);

        if (validTransactions.length === 0) {
            await refreshPendingCount();
            return { synced: 0, conflicts: pending.length, failed: 0, skipped: false };
        }

        let response: Response;
        try {
            response = await apiFetch(SYNC_ROUTE, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ transactions: validTransactions }),
            });
        } catch (err) {
            const message = err instanceof Error ? err.message : "Network error while syncing";
            for (const record of validRecords) {
                await markError(record.id, message);
            }
            return { synced: 0, conflicts: 0, failed: validRecords.length, skipped: false };
        }

        if (!response.ok) {
            // If endpoint doesn't exist yet or server rejects whole batch, keep pending for retry
            // except obvious auth/validation cases.
            let message = `Sync failed (${response.status})`;
            try {
                const body = (await response.json()) as { error?: unknown; message?: unknown };
                const bodyMsg = body?.error ?? body?.message;
                if (typeof bodyMsg === "string") message = bodyMsg;
            } catch {
                // ignore
            }

            const shouldConflict = response.status === 400 || response.status === 409 || response.status === 422;
            for (const record of validRecords) {
                if (shouldConflict) {
                    await markConflict(record.id, message);
                } else {
                    await markError(record.id, message);
                }
            }

            const counts = await summarizeCounts();
            return { synced: counts.syncedDelta, conflicts: counts.conflicts, failed: counts.errors, skipped: false };
        }

        let body: SyncResponse | null = null;
        try {
            body = (await response.json()) as SyncResponse;
        } catch {
            body = null;
        }

        const results = Array.isArray(body?.results) ? body.results : null;

        if (results) {
            const resultByKey = new Map<string, SyncResponseItem>();
            for (const result of results) {
                if (result.idempotencyKey) resultByKey.set(result.idempotencyKey, result);
            }

            for (const record of validRecords) {
                const result = resultByKey.get(record.id);
                if (!result) {
                    // If server omitted it but request succeeded, treat as synced to avoid infinite retry.
                    await markSynced(record.id, null);
                    continue;
                }

                const outcome = getStatusFromResult(result);
                if (outcome === "synced") {
                    await markSynced(record.id, result.transactionId ?? null);
                } else if (outcome === "conflict") {
                    await markConflict(record.id, result.message ?? "Sync conflict");
                } else {
                    await markError(record.id, result.message ?? "Sync failed");
                }
            }
        } else {
            // Defensive fallback: if server returned OK with no per-item results, mark all synced.
            for (const record of validRecords) {
                await markSynced(record.id, null);
            }
        }

        const remaining = await getPendingOutbox();
        if (remaining.length === 0) {
            OfflineStore.markSynced();
        } else {
            await refreshPendingCount();
        }

        const syncedCount = validRecords.length - remaining.filter((r) => validRecords.some((v) => v.id === r.id)).length;
        const conflicts = (await listOutbox("conflict")).length;
        return { synced: Math.max(0, syncedCount), conflicts, failed: remaining.length, skipped: false };
    })().finally(() => {
        syncInFlight = null;
    });

    return syncInFlight;
}

async function summarizeCounts(): Promise<{ syncedDelta: number; conflicts: number; errors: number }> {
    const [conflicts, errors] = await Promise.all([listOutbox("conflict"), listOutbox("error")]);
    return { syncedDelta: 0, conflicts: conflicts.length, errors: errors.length };
}
