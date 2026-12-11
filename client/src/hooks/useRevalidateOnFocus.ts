import { useEffect } from "react";
import { useRevalidator } from "react-router";

/**
 * Revalidates the active route loaders when the user returns to the tab.
 *
 * Mount once in the authenticated layout (`StaticLayout`) so every protected page benefits. There is
 * no interval/polling: it only fires on window "focus" and on `visibilitychange` back to "visible",
 * and only while the revalidator is idle. On routes without a loader (e.g. cashier POS) revalidating
 * is a no-op for that route. Listeners are removed on unmount, so StrictMode double-mounting does
 * not double-subscribe.
 */
export function useRevalidateOnFocus(): void {
    const revalidator = useRevalidator();

    useEffect(() => {
        const revalidateIfIdle = () => {
            if (revalidator.state === "idle") void revalidator.revalidate();
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") revalidateIfIdle();
        };

        window.addEventListener("focus", revalidateIfIdle);
        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            window.removeEventListener("focus", revalidateIfIdle);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [revalidator]);
}

export default useRevalidateOnFocus;
