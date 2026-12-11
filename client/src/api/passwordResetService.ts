// ==============================================================
/**
 * Description: Handles the client-side password reset flow.
 * (1) Requests the reset link for the submitted email via the forgot-password action.
 * (2) Validates the emailed reset token via the reset-password loader.
 * (3) Completes the password reset by storing the new password via the action.
 */
// ==============================================================

// General Imports
import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";

// BuyBuyIn Shared Imports
import {
    CompleteAccountRegistrationSchema,
    ForgotPasswordSchema,
} from "@buybuyin/shared/schema/registration";

// API Services
import { apiFetch } from "./httpClient";

// Routes
import { ROUTES } from "../routes/Routes";

const FALLBACK_ERROR = "Something went wrong. Please try again.";
const NETWORK_ERROR = "Unable to reach the server. Please check your connection and try again.";

export interface ForgotPasswordActionData {
    sent: boolean;
    error?: string;
}

// Requests a reset link for the submitted email. The server always responds generically,
// so the UI simply confirms the request instead of revealing whether the email exists.
export const requestPasswordReset = async ({ request }: ActionFunctionArgs): Promise<ForgotPasswordActionData> => {
    const formData = await request.formData();
    const result = ForgotPasswordSchema.safeParse(formData);

    if (!result.success) {
        return { sent: false, error: result.error.issues[0]?.message ?? "Enter a valid email address." };
    }

    let res: Response;
    try {
        res = await apiFetch("/registration/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ email: result.data.email }),
        });
    } catch {
        return { sent: false, error: NETWORK_ERROR };
    }

    if (res.ok) {
        return { sent: true };
    }

    const apiError = await res.json().catch(() => null);
    const message = apiError?.message ?? apiError?.error ?? FALLBACK_ERROR;

    return { sent: false, error: typeof message === "string" ? message : FALLBACK_ERROR };
};

export interface PasswordResetLoaderData {
    email: string;
    isTokenExpired: boolean;
    message: string;
}

// Validates the emailed reset token and returns the masked email of the account being reset.
export const checkPasswordResetToken = async ({ request }: LoaderFunctionArgs): Promise<PasswordResetLoaderData> => {
    try {
        // Extract the 'token' query parameter
        const token = new URL(request.url).searchParams.get("token") ?? "";

        // Initial check for token length, prevents wasteful query on fake tokens
        if (token.trim().length === 0 || token.trim().length <= 63) {
            throw redirect(ROUTES.AUTH);
        }

        const res = await apiFetch(`/registration/reset-password/verify?token=${token}`, { method: "GET" });

        const result = await res.json().catch(() => null);

        const isTokenExpired = res.status >= 400;

        return {
            email: res.ok ? (result?.email ?? "") : "",
            isTokenExpired,
            message: res.ok ? "" : (result?.message ?? FALLBACK_ERROR),
        };
    } catch {
        throw redirect(ROUTES.AUTH);
    }
};

export interface PasswordResetActionData {
    error: string;
}

// Completes the password reset by storing the user's new password.
export const completePasswordReset = async ({ request }: ActionFunctionArgs) => {
    // Extract the 'token' query parameter
    const token = new URL(request.url).searchParams.get("token") ?? "";

    if (token.trim().length <= 63) {
        return { error: "Invalid or missing password reset link." };
    }

    // Validate the submitted passwords before hitting the server
    const formData = await request.formData();
    const result = CompleteAccountRegistrationSchema.safeParse(formData);

    if (!result.success) {
        const firstIssue = result.error.issues[0];
        return { error: firstIssue?.message ?? "Invalid form submission." };
    }

    let res: Response;
    try {
        res = await apiFetch(`/registration/reset-password?token=${token}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(result.data),
        });
    } catch {
        return { error: NETWORK_ERROR };
    }

    if (res.ok) {
        return redirect(
            `${ROUTES.AUTH}?NOTIF=${encodeURIComponent(
                "Password reset successful. You can now log in with your new password."
            )}`
        );
    }

    const apiError = await res.json().catch(() => null);
    const message = apiError?.message ?? apiError?.error ?? FALLBACK_ERROR;

    return { error: typeof message === "string" ? message : FALLBACK_ERROR };
};
