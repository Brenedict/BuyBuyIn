// General Imports
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useSearchParams } from "react-router";
import { Text } from "../../Text";
import { suppressNextLoading, useIsLoading } from "../../../context/LoadingContext";

type NotificationVariant = "success" | "error";

type Notification = {
    message: string;
    variant: NotificationVariant;
};

let consumedNotifKey: string | null = null;

export function NotificationPopup() {
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();
    const lastHandledKeyRef = useRef<string | null>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const openRef = useRef(false);
    const isLoading = useIsLoading();

    const [notification, setNotification] = useState<Notification | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const notif = searchParams.get("NOTIF");
        const error = searchParams.get("ERROR");
        const statusKey = notif ?? error;

        if (!statusKey) {
            consumedNotifKey = null;
            return;
        }

        const handledKey = `${notif ? "NOTIF" : "ERROR"}:${statusKey}`;
        const locationKeyed = `${location.key}:${handledKey}`;
        if (lastHandledKeyRef.current === locationKeyed || consumedNotifKey === handledKey) return;
        lastHandledKeyRef.current = locationKeyed;
        consumedNotifKey = handledKey;

        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
        openRef.current = true;
        setNotification({ message: statusKey, variant: notif ? "success" : "error" });
        setOpen(true);

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("NOTIF");
        nextParams.delete("ERROR");
        suppressNextLoading();
        setSearchParams(nextParams, { replace: true, preventScrollReset: true });
    }, [searchParams, location.key, setSearchParams]);

    const handleClose = () => {
        if (!openRef.current) return;
        openRef.current = false;
        setOpen(false);
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
            setNotification(null);
            closeTimerRef.current = null;
        }, 180);
    };

    useEffect(() => {
        if (!notification) return;

        const handleEscapeKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                handleClose();
            }
        };

        document.addEventListener("keydown", handleEscapeKey);

        return () => {
            document.removeEventListener("keydown", handleEscapeKey);
        };
    }, [notification]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    if (!notification) return null;

    const [headline, ...issues] = notification.message.split("\n");

    return createPortal(
        <div
            className={`fixed inset-0 z-9999 flex items-center justify-center bg-slate-dark/50 ${
                isLoading ? "hidden" : ""
            } ${open ? "bbi-notif-overlay-enter" : "bbi-notif-overlay-exit"}`}
            onClick={handleClose}
        >
            <div
                className={`mx-4 w-full max-w-md rounded-2xl border border-crimson bg-off-white/95  p-4 text-center ${
                    open ? "bbi-notif-card-enter" : "bbi-notif-card-exit"
                }`}
            >
                <div className="border-2 rounded-2xl px-6 py-8 border-crimson">
                    <Text variant="crimson" size="mediumBig" weight="bold" align="center" className="uppercase">
                        {headline}
                    </Text>
                    {issues.length > 0 && (
                        <div className="flex justify-center">
                            <ul className="mt-2 list-disc space-y-1 pl-6 text-left font-normal normal-case marker:text-crimson">
                                {issues.map((issue, index) => (
                                    <li key={index}>
                                        <Text variant="crimson" size="normal">
                                            {issue}
                                        </Text>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
