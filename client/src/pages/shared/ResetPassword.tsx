// ==============================================================
/**
 * Description: The reset password page opened via the emailed reset link.
 * It lets a user choose a new password for their account.
 * (1) Shows the masked / locked email from the reset token.
 * (2) Collects the new and confirmation passwords, then submits them.
 */
// ==============================================================

// General Imports
import { Form, Link, useActionData, useLoaderData } from "react-router";

// Components
import { BuyBuyInWordmark } from "../../components/BuyBuyInWordmark";
import GeneralInput from "../../components/inputs/GeneralInput";
import PasswordInput from "../../components/inputs/PasswordInput";
import { Button } from "../../components/Button";
import { Text } from "../../components/Text";
import { Card } from "../../components/Card";

// Routes
import { ROUTES } from "../../routes/Routes";

// Services
import { type PasswordResetActionData, type PasswordResetLoaderData } from "../../api/passwordResetService";

function ResetPassword() {
    const loaderData = useLoaderData<PasswordResetLoaderData>();
    const actionData = useActionData<PasswordResetActionData>();

    const isLinkExpired = loaderData.isTokenExpired;

    return (
        <main className="relative flex min-h-screen min-w-[1024px] items-center justify-center overflow-hidden bg-off-white">
            <div aria-hidden className="login-bg-left" />
            <div aria-hidden className="login-bg-right" />

            <div className="relative z-10 flex w-full max-w-[68rem] items-center justify-center">
                <Card>
                    <Card.Body>
                        <div aria-hidden className="login-card-spot" />
                        <div aria-hidden className="login-card-wash" />

                        <div className="relative z-20 flex w-full flex-col items-center gap-6">
                            <BuyBuyInWordmark className="w-[min(15rem,80%)] mb-2" />

                            {isLinkExpired ? (
                                <div className="flex w-full flex-col items-center gap-4 text-center">
                                    <Text size="big" variant="black" weight="bold">
                                        Link Expired or Invalid
                                    </Text>
                                    <Text size="description" variant="slate-dark">
                                        {loaderData.message ||
                                            "This password reset link is no longer valid. Please request a new one."}
                                    </Text>
                                    <Link
                                        to={ROUTES.FORGOT_PASSWORD}
                                        className="font-sans-flex text-small-description text-slate-dark underline underline-offset-2"
                                    >
                                        Request a New Link
                                    </Link>
                                    <Link
                                        to={ROUTES.AUTH}
                                        className="font-sans-flex text-small-description text-slate-dark underline underline-offset-2"
                                    >
                                        Back to Login
                                    </Link>
                                </div>
                            ) : (
                                <>
                                    <div className="flex w-full flex-col gap-1 text-center">
                                        <Text size="big" variant="crimson" weight="bold">
                                            Reset Your Password
                                        </Text>
                                        <Text size="description" variant="slate-dark">
                                            Choose a new password for your account.
                                        </Text>
                                    </div>

                                    <Form method="post" className="flex w-full flex-col gap-5">
                                        {/* Email (locked + masked) */}
                                        <GeneralInput
                                            id="email"
                                            name="email"
                                            type="email"
                                            label="Registered Email"
                                            labelVariant="small"
                                            value={loaderData.email}
                                            disabled
                                            autoComplete="off"
                                            className="login-input"
                                        />

                                        {/* Set New Password */}
                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            label="New Password"
                                            labelVariant="small"
                                            autoComplete="new-password"
                                            placeholder="Enter new password"
                                            required
                                            className="login-input"
                                        />

                                        {/* Confirm New Password */}
                                        <PasswordInput
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            label="Confirm New Password"
                                            labelVariant="small"
                                            autoComplete="new-password"
                                            placeholder="Re-enter new password"
                                            required
                                            className="login-input"
                                        />

                                        {actionData?.error && (
                                            <span className="block text-xs text-crimson">{actionData.error}</span>
                                        )}

                                        <div className="mt-3 flex justify-center">
                                            <Button type="submit" variant="login">
                                                RESET PASSWORD
                                            </Button>
                                        </div>
                                    </Form>
                                </>
                            )}
                        </div>
                    </Card.Body>
                </Card>
            </div>
        </main>
    );
}

export default ResetPassword;
