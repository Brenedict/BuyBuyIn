// API Services
import { apiFetch } from "./httpClient";
import { logoutService } from "./authService";

// BuyBuyIn Shared Imports
import { type UserGlobalContextSchemaType } from "@buybuyin/shared/schema/user";

// GET: Fetches the data of the currently logged-in user. If the user is not authenticated, it will log them out and return null.
export const getUserContextLoader = async (): Promise<UserGlobalContextSchemaType | null> => {
    try {
        const res = await apiFetch("/user/me", {
            retry: true,
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
        });

        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                await logoutService();
            }
            return null;
        }

        return res.json();
    } catch {
        // Network/offline failure: preserve cached session for offline login support.
        return null;
    }
};
