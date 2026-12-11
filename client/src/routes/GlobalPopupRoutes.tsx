/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";

// API Services
import { logoutAction } from "../api/authService";

// Popup Component (lazy-loaded)
const LogoutConfirmationPopup = lazy(() =>
    import("../components/popups/global/AccountPopups").then((m) => ({ default: m.LogoutConfirmationPopup }))
);

export const globalPopups = [
    {
        path: "logout",
        element: (
            <Suspense fallback={null}>
                <LogoutConfirmationPopup />
            </Suspense>
        ),
        action: logoutAction,
    },
];
