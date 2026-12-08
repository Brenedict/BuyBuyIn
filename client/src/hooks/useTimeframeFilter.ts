import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { getTimeframeRange, isWithinTimeframe, type TransactionTimeframe } from "../utils/dateUtils";

const DEFAULT_TIMEFRAME: TransactionTimeframe = "today";
const VALID_TIMEFRAMES: TransactionTimeframe[] = ["today", "last7days", "last30days", "all"];

function parseTimeframe(value: string | null): TransactionTimeframe {
    if (value && VALID_TIMEFRAMES.includes(value as TransactionTimeframe)) {
        return value as TransactionTimeframe;
    }

    return DEFAULT_TIMEFRAME;
}

interface UseTimeframeFilterReturn {
    timeframe: TransactionTimeframe;
    setTimeframe: (next: TransactionTimeframe) => void;
    matchesTimeframe: (dateIso: string) => boolean;
    range: { start: Date; end: Date } | null;
}

export function useTimeframeFilter(): UseTimeframeFilterReturn {
    const [searchParams, setSearchParams] = useSearchParams();

    const timeframe = useMemo(() => parseTimeframe(searchParams.get("timeframe")), [searchParams]);

    const range = useMemo(() => getTimeframeRange(timeframe), [timeframe]);

    const setTimeframe = useCallback(
        (next: TransactionTimeframe) => {
            const nextParams = new URLSearchParams(searchParams);

            if (next === DEFAULT_TIMEFRAME) {
                nextParams.delete("timeframe");
            } else {
                nextParams.set("timeframe", next);
            }

            // Reset pagination so filtered results don't land on an empty page.
            nextParams.delete("page");

            setSearchParams(nextParams);
        },
        [searchParams, setSearchParams]
    );

    const matchesTimeframe = useCallback((dateIso: string) => isWithinTimeframe(dateIso, timeframe), [timeframe]);

    return {
        timeframe,
        setTimeframe,
        matchesTimeframe,
        range,
    };
}
