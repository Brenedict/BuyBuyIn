const FALLBACK_API_URL = "http://localhost:3000/api/v1";

const getHealthUrl = (): string => {
    const api: string = import.meta.env.DEV ? "/api/v1" : import.meta.env.VITE_API_URL || FALLBACK_API_URL;
    return `${api.replace(/\/+$/, "")}/health`;
};

export const getBrowserOnline = (): boolean => {
    if (typeof navigator === "undefined") return true;
    return navigator.onLine;
};

export const pingHealth = async (signal?: AbortSignal): Promise<boolean> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const onAbort = () => controller.abort();
    if (signal) {
        if (signal.aborted) {
            clearTimeout(timeoutId);
            return false;
        }
        signal.addEventListener("abort", onAbort, { once: true });
    }

    try {
        const res = await fetch(getHealthUrl(), {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
        });
        return res.ok;
    } catch {
        return false;
    } finally {
        clearTimeout(timeoutId);
        if (signal) {
            signal.removeEventListener("abort", onAbort);
        }
    }
};

export const startNetworkMonitor = (onChange: (online: boolean) => void): (() => void) => {
    let disposed = false;
    let lastEmitted: boolean | null = null;
    let inFlight: AbortController | null = null;

    const emit = (online: boolean) => {
        if (disposed) return;
        if (lastEmitted === online) return;
        lastEmitted = online;
        onChange(online);
    };

    const check = async () => {
        if (disposed) return;

        if (!getBrowserOnline()) {
            emit(false);
            return;
        }

        if (inFlight) {
            inFlight.abort();
        }

        const controller = new AbortController();
        inFlight = controller;
        const ok = await pingHealth(controller.signal);
        if (inFlight === controller) {
            inFlight = null;
        }
        if (disposed) return;
        emit(ok);
    };

    const handleOnline = () => {
        void check();
    };

    const handleOffline = () => {
        emit(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Emit current browser state immediately so UI reflects offline status before ping completes.
    emit(getBrowserOnline());

    // Initial check
    void check();

    const intervalId = window.setInterval(() => {
        void check();
    }, 15000);

    return () => {
        disposed = true;
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
        window.clearInterval(intervalId);
        if (inFlight) {
            inFlight.abort();
            inFlight = null;
        }
    };
};
