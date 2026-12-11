// General Imports
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { registerSW } from "virtual:pwa-register";

import routes from "./routes";
import { startNetworkMonitor } from "./utils/network";
import OfflineStore from "./api/offlineStore";

if (import.meta.env.PROD) {
    registerSW({
        immediate: true,
        onOfflineReady() {
            console.info("[pwa] App shell cached for offline use.");
        },
        onRegisterError(error) {
            console.warn("[pwa] Service worker registration failed", error);
        },
    });
} else if (import.meta.env.DEV && "serviceWorker" in navigator) {
    // Clean up stale service workers from a previous prod/preview run on the same origin.
    void navigator.serviceWorker.getRegistrations().then((registrations) => {
        void Promise.all(registrations.map((registration) => registration.unregister()));
    });
}

const deferOfflineSyncBootstrap = () => {
    void import("./offline/sync")
        .then(({ refreshPendingCount }) => refreshPendingCount())
        .catch(() => {
            // Offline storage may be unavailable; ignore.
        });
};

if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(() => deferOfflineSyncBootstrap(), { timeout: 1500 });
} else {
    setTimeout(deferOfflineSyncBootstrap, 1500);
}

OfflineStore.setOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);

startNetworkMonitor((online) => {
    OfflineStore.setOffline(!online);
    if (online) {
        void import("./offline/sync")
            .then(async ({ syncOutbox, refreshPendingCount }) => {
                await refreshPendingCount();
                await syncOutbox();
            })
            .catch((err) => {
                console.warn("[offline-sync] Failed to sync outbox on reconnect", err);
            });
    }
});

createRoot(document.getElementById("root")!).render(
    // <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)}></RouterProvider>
    // </StrictMode>,
);
