// ==============================================================
/**
 * Description: Route registrations for the password reset flow.
 * (1) Exposes the forgot-password request page: /forgot-password
 * (2) Exposes the reset password page opened via the emailed link: /reset-password?token=...
 */
// ==============================================================

import { type RouteObject } from "react-router";
import { ROUTES } from "./Routes";
import { checkPasswordResetToken, completePasswordReset, requestPasswordReset } from "../api/passwordResetService";

import ForgotPassword from "../pages/shared/ForgotPassword";
import ResetPassword from "../pages/shared/ResetPassword";

export const passwordResetRoutes: RouteObject[] = [
    {
        // Request a password reset link: /forgot-password
        path: ROUTES.FORGOT_PASSWORD,
        element: <ForgotPassword />,
        action: requestPasswordReset,
    },
    {
        // Route hit from the emailed reset link: /reset-password?token=...
        path: ROUTES.RESET_PASSWORD,
        element: <ResetPassword />,
        loader: checkPasswordResetToken,
        action: completePasswordReset,
    },
];
