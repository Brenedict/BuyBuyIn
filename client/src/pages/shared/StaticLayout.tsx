// General Imports
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import "../../index.css";

// Components
import { NavBar } from "../../components/NavBar";
import { NotificationPopup } from "../../components/popups/global/NotificationPopup";
import { AppBackground } from "../../components/AppBackground";
import { Text } from "../../components/Text";

// Hooks
import { useOfflineStatus } from "../../hooks/useOfflineStatus";
import { useRevalidateOnFocus } from "../../hooks/useRevalidateOnFocus";

// Context
import { useGlobalContext } from "./AccessValidator";

const WELCOME_FLAG_KEY = "buybuyin:welcome";

const ROLE_LABELS: Record<string, string> = {
    SUPERADMIN: "Super Admin",
    HQADMIN: "HQ Admin",
    BRANCHMANAGER: "Branch Manager",
    CASHIER: "Cashier",
};

function formatRoleLabel(role?: string) {
    if (!role) return "";
    return ROLE_LABELS[role] ?? role;
}

function getPageKey(pathname: string) {
    const segments = pathname.split("/").filter(Boolean);
    return "/" + segments.slice(0, 2).join("/");
}

function StaticLayout() {
    const { user } = useGlobalContext();
    const location = useLocation();
    const role = user?.role;
    useRevalidateOnFocus();
    const { isOffline } = useOfflineStatus();
    const prevOfflineRef = useRef(isOffline);
    const [showBackOnline, setShowBackOnline] = useState(false);
    const [welcomeVisible, setWelcomeVisible] = useState(() => {
        if (typeof window === "undefined") return false;
        const flag = sessionStorage.getItem(WELCOME_FLAG_KEY);
        if (!flag) return false;
        sessionStorage.removeItem(WELCOME_FLAG_KEY);
        return true;
    });
    const [welcomeLeaving, setWelcomeLeaving] = useState(false);

    useEffect(() => {
        if (!welcomeVisible) return;

        const leaveTimer = window.setTimeout(() => setWelcomeLeaving(true), 2000);
        const hideTimer = window.setTimeout(() => setWelcomeVisible(false), 2500);
        return () => {
            window.clearTimeout(leaveTimer);
            window.clearTimeout(hideTimer);
        };
    }, [welcomeVisible]);

    useEffect(() => {
        const wasOffline = prevOfflineRef.current;
        prevOfflineRef.current = isOffline;

        if (wasOffline && !isOffline) {
            let cancelled = false;
            queueMicrotask(() => {
                if (!cancelled) setShowBackOnline(true);
            });
            const timer = window.setTimeout(() => {
                if (!cancelled) setShowBackOnline(false);
            }, 3500);

            return () => {
                cancelled = true;
                window.clearTimeout(timer);
            };
        }

        if (isOffline) {
            let cancelled = false;
            queueMicrotask(() => {
                if (!cancelled) setShowBackOnline(false);
            });
            return () => {
                cancelled = true;
            };
        }

        return undefined;
    }, [isOffline]);

    useEffect(() => {
        if (role === "CASHIER" && !isOffline) {
            void import("../../offline/snapshotImport")
                .then(({ fetchAndImportPosSnapshot }) => fetchAndImportPosSnapshot())
                .catch((err) => {
                    console.warn("[offline-snapshot] Background snapshot refresh failed", err);
                });
        }
    }, [role, isOffline]);

    if (!role) return null;

    const pageKey = getPageKey(location.pathname);
    const welcomeName = user?.firstName?.trim() || "there";
    const welcomeRole = formatRoleLabel(user?.role);

    return (
        <main className="relative flex h-screen w-full min-w-0 flex-col overflow-hidden bg-off-white antialiased lg:min-w-[1024px]">
            <AppBackground />

            {welcomeVisible && (
                <div className={`welcome-overlay ${welcomeLeaving ? "welcome-overlay--leave" : ""}`}>
                    <div
                        className="welcome-card"
                        role="status"
                        aria-live="polite"
                        aria-label={`Welcome, ${welcomeName}`}
                        onClick={() => {
                            setWelcomeLeaving(true);
                            window.setTimeout(() => setWelcomeVisible(false), 220);
                        }}
                    >
                        <Text
                            className="welcome-eyebrow"
                            size="small"
                            variant="crimson"
                            weight="bold"
                            align="center"
                        >
                            Signed in
                        </Text>
                        <Text className="welcome-title" size="bigger" variant="brown" weight="bold" align="center">
                            Welcome, <span className="welcome-name">{welcomeName}</span>
                        </Text>
                        {welcomeRole && (
                            <Text
                                className="welcome-role"
                                size="description"
                                variant="maroon"
                                weight="regular"
                                align="center"
                            >
                                {welcomeRole}
                            </Text>
                        )}
                        <div className="welcome-bar" aria-hidden="true">
                            <span className="welcome-bar-fill" />
                        </div>
                    </div>
                </div>
            )}

            {/* Insert Nav */}
            <div className="relative z-20">
                <NavBar role={role}></NavBar>
            </div>

            {(isOffline || showBackOnline) && (
                <div
                    className={`relative z-20 mx-4 mt-3 rounded-xl border px-4 py-2 text-sm font-semibold shadow-sm ui-animate-fade-in ${
                        isOffline
                            ? "border-crimson/40 bg-crimson/10 text-crimson"
                            : "border-slate-dark/20 bg-cream/80 text-slate-dark"
                    }`}
                    role="status"
                    aria-live="polite"
                >
                    {isOffline
                        ? role === "CASHIER"
                            ? "You're offline. Cashier POS will use saved data."
                            : "You're offline. Some actions may be unavailable."
                        : "Back online. Syncing pending changes..."}
                </div>
            )}

            <section className="relative z-10 grow overflow-y-auto overscroll-y-auto p-8">
                <div key={pageKey} className="page-enter min-h-full">
                    <Outlet />
                </div>
            </section>

            <NotificationPopup />
        </main>
    );
}

export default StaticLayout;
