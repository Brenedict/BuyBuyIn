// ==============================================================
/**
 * Description: Route registrations for the account / registration flow.
 * (1) Exposes the account verification route: /verify-email?token=...
 */
// ==============================================================

/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";
import { type RouteObject } from "react-router";
import { ROUTES } from "./Routes";
import { checkAccountRegistrationToken, completeAccountRegistration } from "../api/registrationService";

const AccountRegistration = lazy(() => import("../pages/shared/AccountRegistration"));

export const accountVerificationRoutes: RouteObject[] = [
    {
        // Route hit from the emailed verification link: /verify-email?token=...
        path: ROUTES.VERIFY_ACCOUNT,
        element: (
            <Suspense fallback={null}>
                <AccountRegistration />
            </Suspense>
        ),
        loader: checkAccountRegistrationToken,
        action: completeAccountRegistration,
    },
];
