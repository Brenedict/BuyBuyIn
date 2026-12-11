import { apiFetch } from "../api/httpClient";
import OfflineStore from "../api/offlineStore";
import { getDb } from "./db";
import { SNAPSHOT_TABLES } from "./schema";
import type { PosSnapshotData } from "./types";

const SNAPSHOT_ROUTE = "/pos";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null;

const isPosSnapshotData = (value: unknown): value is PosSnapshotData => {
    if (!isRecord(value)) return false;
    return (
        typeof value.schemaVersion === "number" &&
        typeof value.generatedAt === "string" &&
        isRecord(value.branch) &&
        typeof value.branch.id === "number" &&
        Array.isArray(value.products) &&
        Array.isArray(value.branchInventoryItems) &&
        Array.isArray(value.categories) &&
        Array.isArray(value.productCategories) &&
        Array.isArray(value.branchWideOffers) &&
        Array.isArray(value.branchWideOfferProducts)
    );
};

async function importIntoSqlite(db: Extract<Awaited<ReturnType<typeof getDb>>, { kind: "sqlite" }>, snapshot: PosSnapshotData) {
    db.transaction(() => {
        for (const table of SNAPSHOT_TABLES) {
            db.exec(`DELETE FROM ${table};`);
        }

        const insertMeta = (key: string, value: string) => {
            db.run("INSERT INTO meta (key, value) VALUES (?, ?)", [key, value]);
        };

        insertMeta("schemaVersion", String(snapshot.schemaVersion));
        insertMeta("generatedAt", snapshot.generatedAt);
        insertMeta("branchId", String(snapshot.branch.id));
        insertMeta("branchLocation", snapshot.branch.location);

        for (const p of snapshot.products) {
            db.run(
                `INSERT INTO products (id, product_name, base_price, shelf_price, business_id, supplier_id)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [p.id, p.productName, p.basePrice, p.shelfPrice, p.businessId, p.supplierId]
            );
        }

        for (const item of snapshot.branchInventoryItems) {
            db.run(
                `INSERT INTO branch_inventory_items (id, quantity, reorder_threshold, branch_id, product_id)
                 VALUES (?, ?, ?, ?, ?)`,
                [item.id, item.quantity, item.reorderThreshold, item.branchId, item.productId]
            );
        }

        for (const c of snapshot.categories) {
            db.run(`INSERT INTO categories (id, category_name, business_id) VALUES (?, ?, ?)`, [
                c.id,
                c.categoryName,
                c.businessId,
            ]);
        }

        for (const pc of snapshot.productCategories) {
            db.run(`INSERT INTO product_categories (category_id, product_id) VALUES (?, ?)`, [pc.categoryId, pc.productId]);
        }

        for (const offer of snapshot.branchWideOffers) {
            db.run(
                `INSERT INTO branch_wide_offers (
                    id, offer_name, description, start_date, end_date, is_exclusive, offer_status, offer_type,
                    discount_type, overall_discount_value, business_id, branch_offer_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    offer.id,
                    offer.offerName,
                    offer.description,
                    offer.startDate,
                    offer.endDate,
                    offer.isExclusive ? 1 : 0,
                    offer.offerStatus,
                    offer.offerType,
                    offer.discountType,
                    offer.overallDiscountValue,
                    offer.businessId,
                    offer.branchOfferStatus,
                ]
            );
        }

        for (const row of snapshot.branchWideOfferProducts) {
            db.run(
                `INSERT INTO branch_wide_offer_products (
                    branch_wide_offer_id, product_id, unit_discount_value, required_quantity, discount_type
                ) VALUES (?, ?, ?, ?, ?)`,
                [row.branchWideOfferId, row.productId, row.unitDiscountValue, row.requiredQuantity, row.discountType]
            );
        }
    });
}

async function importIntoIdb(db: Extract<Awaited<ReturnType<typeof getDb>>, { kind: "idb" }>, snapshot: PosSnapshotData) {
    await db.clearStores([
        "branch_wide_offer_products",
        "branch_wide_offers",
        "product_categories",
        "categories",
        "branch_inventory_items",
        "products",
        "meta",
    ]);

    await db.putMany("meta", [
        { key: "schemaVersion", value: String(snapshot.schemaVersion) },
        { key: "generatedAt", value: snapshot.generatedAt },
        { key: "branchId", value: String(snapshot.branch.id) },
        { key: "branchLocation", value: snapshot.branch.location },
    ]);

    await db.putMany(
        "products",
        snapshot.products.map((p) => ({
            id: p.id,
            product_name: p.productName,
            base_price: p.basePrice,
            shelf_price: p.shelfPrice,
            business_id: p.businessId,
            supplier_id: p.supplierId,
        }))
    );

    await db.putMany(
        "branch_inventory_items",
        snapshot.branchInventoryItems.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            reorder_threshold: item.reorderThreshold,
            branch_id: item.branchId,
            product_id: item.productId,
        }))
    );

    await db.putMany(
        "categories",
        snapshot.categories.map((c) => ({ id: c.id, category_name: c.categoryName, business_id: c.businessId }))
    );

    await db.putMany(
        "product_categories",
        snapshot.productCategories.map((pc) => ({ category_id: pc.categoryId, product_id: pc.productId }))
    );

    await db.putMany(
        "branch_wide_offers",
        snapshot.branchWideOffers.map((offer) => ({
            id: offer.id,
            offer_name: offer.offerName,
            description: offer.description,
            start_date: offer.startDate,
            end_date: offer.endDate,
            is_exclusive: offer.isExclusive ? 1 : 0,
            offer_status: offer.offerStatus,
            offer_type: offer.offerType,
            discount_type: offer.discountType,
            overall_discount_value: offer.overallDiscountValue,
            business_id: offer.businessId,
            branch_offer_status: offer.branchOfferStatus,
        }))
    );

    await db.putMany(
        "branch_wide_offer_products",
        snapshot.branchWideOfferProducts.map((row) => ({
            branch_wide_offer_id: row.branchWideOfferId,
            product_id: row.productId,
            unit_discount_value: row.unitDiscountValue,
            required_quantity: row.requiredQuantity,
            discount_type: row.discountType,
        }))
    );
}

async function reapplyPendingOutboxInventoryDecrements(): Promise<void> {
    try {
        const db = await getDb();
        const rows =
            db.kind === "sqlite"
                ? db.selectObjects<{ payload_json: string; status: string }>(
                      "SELECT payload_json, status FROM outbox_transactions WHERE status IN ('pending', 'error')"
                  )
                : (await db.getAll<{ payload_json: string; status: string }>("outbox_transactions")).filter(
                      (row) => row.status === "pending" || row.status === "error"
                  );

        if (rows.length === 0) return;

        const { decrementLocalInventory } = await import("./posRepository");
        for (const row of rows) {
            try {
                const payload = JSON.parse(row.payload_json) as {
                    items?: Array<{ productId?: number; quantity?: number }>;
                };
                const items = Array.isArray(payload.items)
                    ? payload.items
                          .filter(
                              (item): item is { productId: number; quantity: number } =>
                                  typeof item.productId === "number" && typeof item.quantity === "number"
                          )
                          .map((item) => ({ productId: item.productId, quantity: item.quantity }))
                    : [];
                if (items.length > 0) {
                    await decrementLocalInventory(items);
                }
            } catch {
                // Skip malformed outbox rows; sync will handle them.
            }
        }
    } catch (err) {
        console.warn("[offline-snapshot] Failed to reapply pending outbox inventory decrements", err);
    }
}

export async function importPosSnapshot(snapshot: PosSnapshotData): Promise<void> {
    const db = await getDb();
    if (db.kind === "sqlite") {
        await importIntoSqlite(db, snapshot);
    } else {
        await importIntoIdb(db, snapshot);
    }

    // Snapshot replaces inventory quantities from server; reapply local unsynced sales.
    await reapplyPendingOutboxInventoryDecrements();

    OfflineStore.setSnapshotAt(snapshot.generatedAt);
}

export async function fetchAndImportPosSnapshot(): Promise<PosSnapshotData | null> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
        return null;
    }

    try {
        const response = await apiFetch(SNAPSHOT_ROUTE, { method: "GET" });
        if (!response.ok) {
            return null;
        }

        const data: unknown = await response.json();
        if (!isPosSnapshotData(data)) {
            console.warn("[offline-snapshot] Invalid snapshot payload");
            return null;
        }

        await importPosSnapshot(data);
        return data;
    } catch (err) {
        console.warn("[offline-snapshot] Failed to fetch/import snapshot", err);
        return null;
    }
}

export async function getLocalSnapshotMeta(): Promise<{ snapshotAt: string | null; branchId: number | null }> {
    try {
        const db = await getDb();
        if (db.kind === "sqlite") {
            const rows = db.selectObjects<{ key: string; value: string }>("SELECT key, value FROM meta");
            const map = new Map(rows.map((row) => [row.key, row.value]));
            const snapshotAt = map.get("generatedAt") ?? null;
            const branchIdRaw = map.get("branchId");
            const branchId = branchIdRaw ? Number(branchIdRaw) : null;
            return { snapshotAt, branchId: Number.isFinite(branchId) ? branchId : null };
        }

        const rows = await db.getAll<{ key: string; value: string }>("meta");
        const map = new Map(rows.map((row) => [row.key, row.value]));
        const snapshotAt = map.get("generatedAt") ?? null;
        const branchIdRaw = map.get("branchId");
        const branchId = branchIdRaw ? Number(branchIdRaw) : null;
        return { snapshotAt, branchId: Number.isFinite(branchId) ? branchId : null };
    } catch {
        return { snapshotAt: null, branchId: null };
    }
}
