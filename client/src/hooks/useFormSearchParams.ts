import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { useSearchParams } from "react-router";

interface UseFormSearchParamsReturn<T extends Record<string, string>> {
    values: T;
    reset: () => void;
    handleChange: (event: ChangeEvent<HTMLFormElement>) => void;
    submit: (onSubmit?: (params: URLSearchParams) => void) => (event: SubmitEvent<HTMLFormElement>) => void;
}

export interface UseFormSearchParamsOptions {
    /** Delay committing `handleChange` edits to the URL. `0` (default) commits immediately, as before. */
    debounceMs?: number;
}

export function useFormSearchParams<T extends Record<string, string>>(
    defaults: T,
    options?: UseFormSearchParamsOptions
): UseFormSearchParamsReturn<T> {
    const [searchParams, setSearchParams] = useSearchParams();
    const debounceMs = options?.debounceMs ?? 0;

    const [pendingValues, setPendingValues] = useState<Partial<T> | null>(null);
    const pendingValuesRef = useRef<Partial<T> | null>(null);
    const searchParamsRef = useRef(searchParams);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
        searchParamsRef.current = searchParams;
    }, [searchParams]);

    // A pending debounce must never commit after unmount.
    useEffect(() => {
        return () => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        };
    }, []);

    const cancelPendingCommit = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        pendingValuesRef.current = null;
        setPendingValues(null);
    }, []);

    const commitPendingValues = useCallback(() => {
        timerRef.current = null;
        const pending = pendingValuesRef.current;
        if (!pending) return;

        const params = new URLSearchParams(searchParamsRef.current);
        for (const key of Object.keys(defaults)) params.delete(key); // delete only the existing keys in defaults
        for (const key of Object.keys(defaults)) {
            const value = pending[key as keyof T];
            if (typeof value === "string" && value !== "") params.set(key, value); // update only the existing keys in defaults
        }

        pendingValuesRef.current = null;
        setPendingValues(null);
        setSearchParams(params);
    }, [defaults, setSearchParams]);

    // If a param already exists in our current URL, we use that instead of the default
    const urlValues = useMemo<T>(() => {
        const result = { ...defaults };
        for (const key of Object.keys(defaults) as (keyof T)[]) {
            const fromUrl = searchParams.get(String(key));
            if (fromUrl !== null) result[key] = fromUrl as T[keyof T];
        }
        return result;
    }, [defaults, searchParams]);

    // While a debounced commit is pending, expose the pending values (merged over the URL)
    // so controlled inputs stay responsive; the URL catches up when the debounce fires.
    const values = useMemo<T>(
        () => (debounceMs > 0 && pendingValues ? { ...urlValues, ...pendingValues } : urlValues),
        [debounceMs, pendingValues, urlValues]
    );

    const reset = useCallback(() => {
        cancelPendingCommit();
        const next = new URLSearchParams(searchParams);
        for (const key of Object.keys(defaults)) next.delete(key); // delete only the existing keys in defaults
        setSearchParams(next);
    }, [cancelPendingCommit, defaults, searchParams, setSearchParams]);

    const formUpdate = useCallback(
        (event: SubmitEvent<HTMLFormElement> | ChangeEvent<HTMLFormElement>) => {
            const form = event.currentTarget;
            const formData = new FormData(form);

            const params = new URLSearchParams(searchParams);
            for (const key of Object.keys(defaults)) params.delete(key); // delete only the existing keys in defaults

            for (const key of Object.keys(defaults)) {
                const value = formData.get(String(key));
                if (typeof value === "string" && value !== "") params.set(key, value); // update only the existing keys in defaults
            }

            setSearchParams(params);
            return params;
        },
        [defaults, searchParams, setSearchParams]
    );

    // Capture form values synchronously: `event.currentTarget` may be stale by the time a debounce fires.
    const readFormValues = useCallback(
        (event: SubmitEvent<HTMLFormElement> | ChangeEvent<HTMLFormElement>): Partial<T> => {
            const formData = new FormData(event.currentTarget);
            const captured: Partial<T> = {};
            for (const key of Object.keys(defaults) as (keyof T)[]) {
                const value = formData.get(String(key));
                captured[key] = (typeof value === "string" ? value : "") as T[keyof T];
            }
            return captured;
        },
        [defaults]
    );

    const submit = useCallback(
        (onSubmit?: (params: URLSearchParams) => void) => (event: SubmitEvent<HTMLFormElement>) => {
            event.preventDefault();

            if (debounceMs > 0) {
                // Flush: cancel any pending debounce and commit the submitted values immediately.
                const captured = readFormValues(event);
                cancelPendingCommit();

                const params = new URLSearchParams(searchParams);
                for (const key of Object.keys(defaults)) params.delete(key); // delete only the existing keys in defaults
                for (const key of Object.keys(defaults)) {
                    const value = captured[key as keyof T];
                    if (typeof value === "string" && value !== "") params.set(key, value); // update only the existing keys in defaults
                }

                setSearchParams(params);
                onSubmit?.(params);
                return;
            }

            const params = formUpdate(event);
            onSubmit?.(params);
        },
        [cancelPendingCommit, debounceMs, defaults, formUpdate, readFormValues, searchParams, setSearchParams]
    );

    const handleChange = useCallback(
        (event: ChangeEvent<HTMLFormElement>) => {
            if (debounceMs <= 0) {
                formUpdate(event);
                return;
            }

            const captured = readFormValues(event);
            pendingValuesRef.current = captured;
            setPendingValues(captured);

            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(commitPendingValues, debounceMs);
        },
        [commitPendingValues, debounceMs, formUpdate, readFormValues]
    );

    return {
        values,
        reset,
        handleChange,
        submit,
    };
}
