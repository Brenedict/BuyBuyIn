// ==============================================================
/**
 * Description: The "Forgot Password" page.
 * It collects the account email and requests a password reset link.
 * (1) Shows a confirmation message once the request is submitted.
 * (2) Never reveals whether the email belongs to an account.
 */
// ==============================================================

// General Imports
import { Form, Link, useActionData } from "react-router";

// Components
import { BuyBuyInWordmark } from "../../components/BuyBuyInWordmark";
import GeneralInput from "../../components/inputs/GeneralInput";
import { Button } from "../../components/Button";
import { Text } from "../../components/Text";
import { Card } from "../../components/Card";

// Routes
import { ROUTES } from "../../routes/Routes";

// Services
import { type ForgotPasswordActionData } from "../../api/passwordResetService";

function ForgotPassword() {
    const actionData = useActionData<ForgotPasswordActionData>();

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

                            {actionData?.sent ? (
                                <div className="flex w-full flex-col items-center gap-4 text-center">
                                    <Text size="big" variant="crimson" weight="bold">
                                        Check Your Email
                                    </Text>
                                    <Text size="description" variant="slate-dark">
                                        If an account exists for that email, we have sent a password reset link. It
                                        expires in a few minutes.
                                    </Text>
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
                                            Forgot Password
                                        </Text>
                                        <Text size="description" variant="slate-dark">
                                            Enter your registered email and we will send you a reset link.
                                        </Text>
                                    </div>

                                    <Form method="post" className="flex w-full flex-col gap-5">
                                        <GeneralInput
                                            id="email"
                                            name="email"
                                            type="email"
                                            label="Registered Email"
                                            labelVariant="small"
                                            autoComplete="email"
                                            placeholder="Enter your email"
                                            required
                                            className="login-input"
                                        />

                                        {actionData?.error && (
                                            <span className="block text-xs text-crimson">{actionData.error}</span>
                                        )}

                                        <div className="mt-3 flex justify-center">
                                            <Button type="submit" variant="login">
                                                SEND RESET LINK
                                            </Button>
                                        </div>

                                        <div className="text-center font-sans-flex text-small-description text-slate-dark">
                                            <Link
                                                to={ROUTES.AUTH}
                                                className="underline underline-offset-2 transition-colors hover:text-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 rounded-sm"
                                            >
                                                Back to Login
                                            </Link>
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

export default ForgotPassword;
