import { useCallback, useLayoutEffect, useMemo } from "react";
import { useSearchParams } from "react-router";

interface UseTablePaginationReturn {
    page: number;
    setPage: (page: number) => void;
}

function clampPage(page: number, maxPages: number): number {
    if (!Number.isFinite(page) || page < 1) return 1;
    return Math.min(Math.floor(page), Math.max(1, maxPages));
}

function readPageParam(params: URLSearchParams, pageKey: string): number {
    const raw = params.get(pageKey);
    if (raw === null) return 1;

    const value = Number(raw);
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1) return 1;
    return value;
}

export function useTablePagination<T>(rows: T[], pageKey: string, maxItems: number): UseTablePaginationReturn {
    const [searchParams, setSearchParams] = useSearchParams();
    const maxPages = Math.max(1, Math.ceil(rows.length / maxItems));
    const page = useMemo(
        () => clampPage(readPageParam(searchParams, pageKey), maxPages),
        [searchParams, pageKey, maxPages]
    );

    const setPage = useCallback(
        (requestedPage: number) => {
            const clampedPage = clampPage(requestedPage, maxPages);
            const urlPage = readPageParam(searchParams, pageKey);
            if (clampedPage === urlPage) return;

            const newParams = new URLSearchParams(searchParams);
            if (clampedPage !== 1) newParams.set(pageKey, clampedPage.toString());
            else newParams.delete(pageKey);
            setSearchParams(newParams, { replace: true });
        },
        [maxPages, pageKey, searchParams, setSearchParams]
    );

    useLayoutEffect(() => {
        const urlPage = readPageParam(searchParams, pageKey);
        if (page === urlPage) return;

        const newParams = new URLSearchParams(searchParams);
        if (page !== 1) newParams.set(pageKey, page.toString());
        else newParams.delete(pageKey);
        setSearchParams(newParams, { replace: true });
    }, [page, pageKey, searchParams, setSearchParams]);

    return {
        page,
        setPage,
    };
}
