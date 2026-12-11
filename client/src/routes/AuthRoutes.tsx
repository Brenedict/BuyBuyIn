/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";
import { redirect, type ActionFunctionArgs, type RouteObject } from "react-router";

import { LoginSchema } from "@buybuyin/shared/schema/login";
import { checkAuthService } from "../api/authService";
import { apiFetch } from "../api/httpClient";
import InMemoryStore from "../api/inMemoryStore";
import OfflineStore from "../api/offlineStore";
import type { UserGlobalContextSchemaType } from "@buybuyin/shared/schema/user";
import { ROUTES } from "./Routes";
import { markCashierOpeningCountPending } from "../utils/cashierShiftSession";
import {
    clearExplicitLogout,
    getOfflineSession,
    hasExplicitLogoutMarker,
    saveOfflineSession,
} from "../utils/offlineSession";

const Login = lazy(() => import("../pages/shared/Login"));

const PROTECTED_ROOT = "/";

const WELCOME_FLAG_KEY = "buybuyin:welcome";

const isOfflineMode = (): boolean => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return true;
    return OfflineStore.getState().isOffline;
};

const attemptOfflineLogin = (typedEmail: string) => {
    const cached = getOfflineSession();

    if (!cached || cached.user.role !== "CASHIER") {
        return redirect(
            `${ROUTES.AUTH}?NOTIF=${encodeURIComponent(
                "Offline login requires a previously signed-in Cashier account on this device."
            )}`
        );
    }

    const normalizedTypedEmail = typedEmail.trim().toLowerCase();
    const normalizedCachedEmail = cached.user.email.trim().toLowerCase();

    if (normalizedTypedEmail !== normalizedCachedEmail) {
        return redirect(
            `${ROUTES.AUTH}?NOTIF=${encodeURIComponent(
                "Offline login is only available for the previously signed-in Cashier account on this device."
            )}`
        );
    }

    InMemoryStore.setUserContext(cached.user);
    InMemoryStore.setAccessToken("offline-session");
    clearExplicitLogout();
    if (typeof window !== "undefined") {
        sessionStorage.setItem(WELCOME_FLAG_KEY, "1");
    }
    markCashierOpeningCountPending();
    return redirect(PROTECTED_ROOT);
};

export const loginAction = async ({ request }: ActionFunctionArgs) => {
    const formData = await request.formData();
    const result = LoginSchema.safeParse(formData);

    if (!result.success) {
        return null;
    }

    const user = result.data;
    const wasOfflineMode = isOfflineMode();

    try {
        const res = await apiFetch("/auth/login", {
            retry: false,
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ email: user?.email, password: user?.password }),
        });

        if (res.ok) {
            const payload = (await res.json().catch(() => null)) as { accessToken?: string } | null;
            if (payload?.accessToken) {
                InMemoryStore.setAccessToken(payload.accessToken);
                try {
                    const meRes = await apiFetch("/user/me", {
                        retry: false,
                        method: "GET",
                        headers: { Accept: "application/json" },
                    });
                    if (meRes.ok) {
                        const userContext = (await meRes.json().catch(() => null)) as UserGlobalContextSchemaType | null;
                        if (userContext?.role === "CASHIER") {
                            InMemoryStore.setUserContext(userContext);
                            saveOfflineSession(userContext);
                        } else if (userContext) {
                            InMemoryStore.setUserContext(userContext);
                        }
                    }
                } catch {
                    // Non-blocking: login already succeeded.
                }
                clearExplicitLogout();
                if (typeof window !== "undefined") {
                    sessionStorage.setItem(WELCOME_FLAG_KEY, "1");
                }
                markCashierOpeningCountPending();
                return redirect(PROTECTED_ROOT);
            }
        }

        if (res.status === 401) {
            const data = (await res.json().catch(() => null)) as { message?: string } | null;

            InMemoryStore.setAccessToken(null);
            return redirect(`${ROUTES.AUTH}?NOTIF=${encodeURIComponent(data?.message ?? "Invalid credentials.")}`);
        }

        return null;
    } catch (error) {
        const browserOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
        const offlineMode = !browserOnline || wasOfflineMode;

        if (offlineMode) {
            return attemptOfflineLogin(user.email);
        }

        if (error instanceof TypeError) {
            // Browser appears online but the server could not be reached.
            return redirect(
                `${ROUTES.AUTH}?NOTIF=${encodeURIComponent(
                    "Cannot reach the server. Please check your connection and try again."
                )}`
            );
        }

        return redirect(
            `${ROUTES.AUTH}?NOTIF=${encodeURIComponent("Unable to log in right now. Please try again.")}`
        );
    }
};

export const authLoader = async () => {
    const isOffline = !navigator.onLine || OfflineStore.getState().isOffline;
    const existingUser = InMemoryStore.getUserContext();
    const explicitLogout = hasExplicitLogoutMarker();

    if (!explicitLogout && isOffline && existingUser?.role === "CASHIER") {
        return redirect(PROTECTED_ROOT);
    }

    if (!explicitLogout && isOffline) {
        const cached = getOfflineSession();
        if (cached?.user.role === "CASHIER") {
            InMemoryStore.setUserContext(cached.user);
            if (!InMemoryStore.getAccessToken()) {
                InMemoryStore.setAccessToken("offline-session");
            }
            return redirect(PROTECTED_ROOT);
        }
    }

    const isAuthenticated = await checkAuthService();

    if (isAuthenticated) {
        return redirect(PROTECTED_ROOT);
    }

    return null;
};

export const authRoutes: RouteObject[] = [
    {
        // Login Route: /auth
        path: ROUTES.AUTH,
        element: (
            <Suspense fallback={null}>
                <Login />
            </Suspense>
        ),
        action: loginAction,
        loader: authLoader,
    },
];
