// General Imports
import type { RouteObject } from "react-router";

// Routes
import { authRoutes } from "./routes/AuthRoutes";
import { protectedRoutes } from "./routes/ProtectedRoutes";
import { accountVerificationRoutes } from "./routes/RegistrationRoutes";
import { passwordResetRoutes } from "./routes/PasswordResetRoutes";

import { LoaderWrapper } from "./context/LoadingContext";

const routes: RouteObject[] = [
    {
        path: "",
        element: <LoaderWrapper />,
        children: [
            // Account auth related URLs
            ...authRoutes,

            // Emailed account verification link: /verify-email?token=...
            ...accountVerificationRoutes,

            // Forgot / reset password: /forgot-password and /reset-password?token=...
            ...passwordResetRoutes,

            // Role based URLs: /cashier, /branch-manager, /hq-admin, /super-admin
            ...protectedRoutes,

            // TODO: Add Error Page handling here (preferrably refer to Richard)
            // {
            //     path: "*",
            //     element: <NotFoundPage />,
            // },
        ],
    },
];

export default routes;
