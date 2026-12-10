import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Outlet, useNavigation } from "react-router";
import { LoadingOverlay } from "../components/LoadingOverlay";

/* eslint-disable react-refresh/only-export-components */
const SHOW_DELAY_MS = 200; // don't show delay if the load is quick
const MIN_DISPLAY_MS = 400; // show loading for at least this long

type Listener = () => void;

let inFlight = 0;
let visible = false;
let shownAt: number | null = null;
let showDelayTimer: ReturnType<typeof setTimeout> | null = null;
let minDisplayTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<Listener>();

let suppressNext = false;
export const suppressNextLoading = () => {
    suppressNext = true;
};

const emit = () => listeners.forEach((l) => l());

const clearShowDelay = () => {
    if (showDelayTimer) {
        clearTimeout(showDelayTimer);
        showDelayTimer = null;
    }
};

const clearMinDisplay = () => {
    if (minDisplayTimer) {
        clearTimeout(minDisplayTimer);
        minDisplayTimer = null;
    }
};

export const beginLoading = () => {
    inFlight += 1;
    if (inFlight === 1) {
        clearMinDisplay();
        clearShowDelay();

        // Show the loading overlay after the show delay
        showDelayTimer = setTimeout(() => {
            showDelayTimer = null;
            if (inFlight > 0) {
                shownAt = Date.now();
                visible = true;
                emit();
            }
        }, SHOW_DELAY_MS);
    }
};

export const endLoading = () => {
    inFlight = Math.max(0, inFlight - 1);
    if (inFlight > 0) return;

    // Check if loading finished fast than show delay
    if (!visible) {
        clearShowDelay();
        return;
    }

    const elapsed = shownAt ? Date.now() - shownAt : MIN_DISPLAY_MS;
    const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed);
    clearMinDisplay();
    minDisplayTimer = setTimeout(() => {
        minDisplayTimer = null;
        if (inFlight === 0) {
            visible = false;
            shownAt = null;
            emit();
        }
    }, remaining);
};

export const subscribeLoading = (listener: Listener): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const getLoadingSnapshot = (): boolean => visible;

export const useIsLoading = (): boolean => useSyncExternalStore(subscribeLoading, getLoadingSnapshot);

const OVERLAY_EXIT_MS = 180;

export function LoadingProvider({ children }: { children: ReactNode }) {
    const visible = useSyncExternalStore(subscribeLoading, getLoadingSnapshot);
    const [isExiting, setIsExiting] = useState(false);
    const [prevVisible, setPrevVisible] = useState(visible);

    if (visible !== prevVisible) {
        setPrevVisible(visible);
        setIsExiting(!visible);
    }

    useEffect(() => {
        if (!isExiting) return;
        const timeout = setTimeout(() => setIsExiting(false), OVERLAY_EXIT_MS);
        return () => clearTimeout(timeout);
    }, [isExiting]);

    const shouldRender = visible || isExiting;

    return (
        <>
            {children}
            {shouldRender ? (
                <LoadingOverlay
                    open={visible}
                    onExited={() => {
                        setIsExiting(false);
                    }}
                />
            ) : null}
        </>
    );
}

export function LoaderWrapper() {
    const navigation = useNavigation();
    const isNavigating = navigation.state !== "idle";
    const wasNavigating = useRef(false);
    const wasLoadingTracked = useRef(false);

    useEffect(() => {
        if (isNavigating && !wasNavigating.current) {
            wasNavigating.current = true;
            if (suppressNext) {
                suppressNext = false;
                wasLoadingTracked.current = false;
            } else {
                wasLoadingTracked.current = true;
                beginLoading();
            }
        } else if (!isNavigating && wasNavigating.current) {
            wasNavigating.current = false;
            if (wasLoadingTracked.current) {
                wasLoadingTracked.current = false;
                endLoading();
            }
        }
    }, [isNavigating]);

    return (
        <LoadingProvider>
            <Outlet />
        </LoadingProvider>
    );
}
