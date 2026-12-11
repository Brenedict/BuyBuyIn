
// API Services
import { logoutAction } from "../api/authService";

// Popup Component
import { LogoutConfirmationPopup } from "../components/popups/global/AccountPopups";

export const globalPopups = [
    {
        path: "logout",
        element: <LogoutConfirmationPopup />,
        action: logoutAction,
    },
];
