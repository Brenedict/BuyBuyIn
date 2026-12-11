import type { UserGlobalContextSchemaType } from "@buybuyin/shared/schema/user";

const OFFLINE_SESSION_KEY = "buybuyin.offlineSession";
const EXPLICIT_LOGOUT_KEY = "buybuyin:explicitLogout";

export type OfflineCachedSession = {
    user: UserGlobalContextSchemaType;
    savedAt: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === "object" && value !== null;
};

const isNonEmptyString = (value: unknown): value is string => {
    return typeof value === "string" && value.trim().length > 0;
};

const isOptionalString = (value: unknown): value is string | undefined => {
    return value === undefined || typeof value === "string";
};

const isValidCachedSession = (value: unknown): value is OfflineCachedSession => {
    if (!isRecord(value)) return false;
    if (!isRecord(value.user)) return false;
    if (typeof value.savedAt !== "string") return false;

    const user = value.user;
    const hasValidId = typeof user.id === "number" && Number.isInteger(user.id) && user.id > 0;
    const hasValidRole = user.role === "CASHIER";

    return (
        hasValidId &&
        isNonEmptyString(user.email) &&
        isNonEmptyString(user.firstName) &&
        isNonEmptyString(user.lastName) &&
        hasValidRole &&
        isOptionalString(user.businessName) &&
        isOptionalString(user.branchName)
    );
};

export const saveOfflineSession = (user: UserGlobalContextSchemaType): void => {
    if (typeof window === "undefined") return;
    if (user.role !== "CASHIER") return;

    const payload: OfflineCachedSession = {
        user,
        savedAt: new Date().toISOString(),
    };

    window.localStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(payload));
};

export const getOfflineSession = (): OfflineCachedSession | null => {
    if (typeof window === "undefined") return null;

    const raw = window.localStorage.getItem(OFFLINE_SESSION_KEY);
    if (!raw) return null;

    try {
        const parsed: unknown = JSON.parse(raw);
        if (!isValidCachedSession(parsed)) {
            window.localStorage.removeItem(OFFLINE_SESSION_KEY);
            return null;
        }

        return parsed;
    } catch {
        window.localStorage.removeItem(OFFLINE_SESSION_KEY);
        return null;
    }
};

export const clearOfflineSession = (): void => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(OFFLINE_SESSION_KEY);
};

export const getOfflineCashierSession = (): OfflineCachedSession | null => {
    const session = getOfflineSession();
    if (!session) return null;
    if (session.user.role !== "CASHIER") return null;
    return session;
};

export const markExplicitLogout = (): void => {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, "1");
};

export const clearExplicitLogout = (): void => {
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
};

export const hasExplicitLogoutMarker = (): boolean => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(EXPLICIT_LOGOUT_KEY) === "1";
};
