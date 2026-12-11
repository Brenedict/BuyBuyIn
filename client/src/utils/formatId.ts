export type IdKind = "transaction" | "branch" | "user" | "business";

const ID_CONFIG: Record<IdKind, { prefix: string; pad: number }> = {
    transaction: { prefix: "TXN", pad: 6 },
    branch: { prefix: "BR", pad: 4 },
    user: { prefix: "USR", pad: 4 },
    business: { prefix: "BIZ", pad: 4 },
};

function normalizeId(value: number | string): string {
    return String(value).trim();
}

export function formatId(kind: IdKind, value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === "") return "—";
    const { prefix, pad } = ID_CONFIG[kind];
    const raw = normalizeId(value);
    const numeric = Number(raw);

    if (Number.isFinite(numeric) && numeric >= 0 && /^\d+$/.test(raw)) {
        return `${prefix}-${raw.padStart(pad, "0")}`;
    }

    return `${prefix}-${raw}`;
}

export function formatTransactionId(value: number | string | null | undefined): string {
    return formatId("transaction", value);
}

export function formatBranchId(value: number | string | null | undefined): string {
    return formatId("branch", value);
}

export function formatUserId(value: number | string | null | undefined): string {
    return formatId("user", value);
}

export function formatBusinessId(value: number | string | null | undefined): string {
    return formatId("business", value);
}
