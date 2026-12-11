const OPENING_COUNT_PENDING_KEY = "buybuyin:cashier-opening-count-pending";

export function markCashierOpeningCountPending() {
    if (typeof window !== "undefined") {
        window.sessionStorage.setItem(OPENING_COUNT_PENDING_KEY, "1");
    }
}

export function consumeCashierOpeningCountPending() {
    if (typeof window === "undefined") return false;

    const isPending = window.sessionStorage.getItem(OPENING_COUNT_PENDING_KEY) === "1";
    if (isPending) window.sessionStorage.removeItem(OPENING_COUNT_PENDING_KEY);
    return isPending;
}