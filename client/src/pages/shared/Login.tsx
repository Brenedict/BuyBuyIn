// General Imports
import { useEffect, useState } from "react";
import { Form, Link, useNavigation, useSearchParams } from "react-router";

// Material UI Icons
import WifiOffIcon from "@mui/icons-material/WifiOff";

// Components
import { BuyBuyInWordmark } from "../../components/BuyBuyInWordmark";
import PasswordInput from "../../components/inputs/PasswordInput";
import GeneralInput from "../../components/inputs/GeneralInput";
import { Button } from "../../components/Button";
import { LoginNotifPopup } from "../../components/popups/global/AccountPopups";
import { AppBackground } from "../../components/AppBackground";
import { Text } from "../../components/Text";

import { useOfflineStatus } from "../../hooks/useOfflineStatus";

import { ROUTES } from "../../routes/Routes";

import introWordmarkSvg from "../../assets/buybuyin-wordmark-intro.svg?raw";

type IntroPhase = "intro" | "settle" | "done";

const TAGLINE = "A Centralized Point of Sale Management System";
const INTRO_HOLD_MS = 8000;
const SETTLE_MS = 1100;
const TYPE_START_MS = 1500;
const TYPE_INTERVAL_MS = 45;

const INTRO_LOGO = (
    <div className="login-intro-brand w-[min(34rem,82vw)]">
        <div className="login-intro-wordmark" dangerouslySetInnerHTML={{ __html: introWordmarkSvg }} />
    </div>
);

// MAIN COMPONENT
export function Login() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loginNotif, setloginNotif] = useState<string>("");
    const [notifModalOpen, setNotifModalOpen] = useState(false);
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";
    const { isOffline } = useOfflineStatus();
    const [introPhase, setIntroPhase] = useState<IntroPhase>(() => {
        if (typeof window === "undefined") return "done";
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "done" : "intro";
    });
    const [typedCount, setTypedCount] = useState(0);

    useEffect(() => {
        if (introPhase === "done") return;

        if (introPhase === "intro") {
            const timer = window.setTimeout(() => setIntroPhase("settle"), INTRO_HOLD_MS);
            return () => window.clearTimeout(timer);
        }

        const timer = window.setTimeout(() => setIntroPhase("done"), SETTLE_MS);
        return () => window.clearTimeout(timer);
    }, [introPhase]);

    useEffect(() => {
        if (introPhase !== "intro") return;

        let intervalId: number | undefined;
        const startId = window.setTimeout(() => {
            intervalId = window.setInterval(() => {
                setTypedCount((prev) => {
                    if (prev >= TAGLINE.length) {
                        if (intervalId) window.clearInterval(intervalId);
                        return prev;
                    }
                    return prev + 1;
                });
            }, TYPE_INTERVAL_MS);
        }, TYPE_START_MS);

        return () => {
            window.clearTimeout(startId);
            if (intervalId) window.clearInterval(intervalId);
        };
    }, [introPhase]);

    useEffect(() => {
        const statusKey = searchParams.get("NOTIF");

        if (statusKey) {
            setloginNotif(statusKey);
            setNotifModalOpen(true);

            // Clean up query param from URL
            const newParams = new URLSearchParams(searchParams);
            newParams.delete("NOTIF");
            setSearchParams(newParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const handleCloseModal = () => {
        setNotifModalOpen(false);
        setloginNotif(""); // Reset string state on close
    };

    const introVisible = introPhase !== "done";
    const contentVisible = introPhase !== "intro";
    const arrived = introPhase === "done";
    const typedTagline = TAGLINE.slice(0, typedCount);
    const showCaret = introPhase === "intro";

    return (
        <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#FEFCED] px-4 py-10 sm:px-8">
            <AppBackground />

            {introVisible && (
                <div
                    className={`login-intro ${introPhase === "settle" ? "login-intro--settle" : ""}`}
                    aria-hidden="true"
                >
                    <div className="login-intro-curtain" />
                    <div className="login-intro-wordmark-wrap">
                        {INTRO_LOGO}
                        <Text className="login-intro-tag italic" size="medium" weight="bold" variant="slate-medium">
                            <span>{typedTagline}</span>
                            {showCaret && <span className="login-type-caret" aria-hidden="true" />}
                        </Text>
                    </div>
                </div>
            )}

            <div
                className={`relative z-10 flex w-full max-w-[96rem] flex-col items-center gap-6 overflow-hidden lg:block lg:h-[50rem] lg:rounded-[2rem] lg:shadow-2xl ${
                    contentVisible ? "login-stage--visible" : "login-stage--hidden"
                }`}
            >
                <section className="login-panel relative z-[2] hidden h-full items-center overflow-hidden rounded-[2rem] lg:flex lg:w-[64%]">
                    <div className="relative z-20 flex h-full w-[78%] items-center justify-center px-6">
                        <BuyBuyInWordmark
                            className={`login-wordmark-final login-wordmark-final--desktop w-[min(29rem,92%)] translate-x-6 -translate-y-10 ${
                                contentVisible && !arrived ? "login-wordmark-final--arrive" : ""
                            } ${arrived ? "login-wordmark-final--settled" : ""}`}
                        />
                    </div>
                </section>

                <div aria-hidden className="login-mover" />

                <BuyBuyInWordmark
                    className={`login-wordmark-final login-wordmark-final--mobile relative z-20 mb-2 w-[min(26rem,92vw)] lg:hidden ${
                        contentVisible && !arrived ? "login-wordmark-final--arrive" : ""
                    } ${arrived ? "login-wordmark-final--settled" : ""}`}
                />

                <section
                    className={`login-card relative z-[3] flex w-full max-w-[34rem] items-center overflow-hidden rounded-[1.75rem] px-8 py-12 sm:px-14 lg:absolute lg:top-0 lg:right-0 lg:h-full lg:w-[50%] lg:max-w-none ${
                        contentVisible ? "login-card--reveal" : "login-card--hidden"
                    }`}
                >
                    <div aria-hidden className="login-card-spot" />
                    <div aria-hidden className="login-card-wash" />

                    <Form method="post" className="relative z-20 flex w-full flex-col gap-6">
                        {isOffline && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="login-field-reveal flex w-full items-center gap-1.5 rounded-lg border border-crimson/15 bg-crimson/5 px-3 py-2"
                                style={{ ["--ui-delay" as string]: "160ms" }}
                            >
                                <WifiOffIcon sx={{ fontSize: 16 }} className="shrink-0 text-crimson" />
                                <Text size="small" weight="medium" variant="crimson">
                                    You're offline. Some actions may be unavailable.
                                </Text>
                            </div>
                        )}

                        <div className="login-field-reveal w-full" style={{ ["--ui-delay" as string]: "220ms" }}>
                            <label
                                htmlFor="email"
                                className="mb-2 block font-sans-flex text-normal font-bold text-crimson"
                            >
                                Email
                            </label>
                            <GeneralInput
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="Enter Email"
                                required
                                className="login-input"
                            />
                        </div>

                        <div
                            className="login-password login-field-reveal w-full"
                            style={{ ["--ui-delay" as string]: "300ms" }}
                        >
                            <label
                                htmlFor="password"
                                className="mb-2 block font-sans-flex text-normal font-bold text-crimson"
                            >
                                Password
                            </label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="current-password"
                                placeholder="Enter Password"
                                required
                                className="login-input"
                            />
                        </div>

                        <div
                            className="login-field-reveal mt-3 flex flex-col items-center gap-4"
                            style={{ ["--ui-delay" as string]: "380ms" }}
                        >
                            <Button type="submit" variant="login" aria-busy={isSubmitting}>
                                {isSubmitting ? "LOGGING IN..." : "LOG IN"}
                            </Button>

                            <div className="text-center font-sans-flex text-small-description text-slate-dark">
                                <Link
                                    to={ROUTES.FORGOT_PASSWORD}
                                    className="underline underline-offset-2 transition-colors hover:text-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 rounded-sm"
                                >
                                    Forgot Password?
                                </Link>
                                <br />
                                <a
                                    href="#help"
                                    className="underline underline-offset-2 transition-colors hover:text-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-2 rounded-sm"
                                >
                                    Help?
                                </a>
                            </div>
                        </div>
                    </Form>

                    {notifModalOpen && <LoginNotifPopup handleClose={handleCloseModal} description={loginNotif} />}
                </section>
            </div>
        </main>
    );
}

export default Login;
