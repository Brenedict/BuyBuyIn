const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

const pad = (value: number) => value.toString().padStart(2, "0");

// NOTE: Formats the date as "09/01/2026"
export function formatShortDate(date: Date): string {
    return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

// NOTE: Formats the date as "September 1, 2026".
export function formatFullDate(date: Date): string {
    return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

// NOTE: Formats the date as "Jun 12".
export function formatMonthDay(date: Date): string {
    return `${MONTH_NAMES[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
}

// NOTE: Formats the time as "12:00 PM" (12-hour clock).
export function formatTime(date: Date): string {
    const hours = date.getHours();
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    const period = hours >= 12 ? "PM" : "AM";

    return `${hour12}:${pad(date.getMinutes())} ${period}`;
}

export type TransactionTimeframe = "today" | "last7days" | "last30days" | "all";

function startOfLocalDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
}

function endOfLocalDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
}

export function getTimeframeRange(
    timeframe: TransactionTimeframe,
    now: Date = new Date()
): { start: Date; end: Date } | null {
    if (timeframe === "all") return null;

    const end = endOfLocalDay(now);

    if (timeframe === "today") {
        return { start: startOfLocalDay(now), end };
    }

    const daysBack = timeframe === "last7days" ? 6 : 29;
    const start = startOfLocalDay(now);
    start.setDate(start.getDate() - daysBack);

    return { start, end };
}

export function getPreviousTimeframeRange(
    timeframe: TransactionTimeframe,
    now: Date = new Date()
): { start: Date; end: Date } | null {
    if (timeframe === "all") return null;

    if (timeframe === "today") {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);

        return { start: startOfLocalDay(yesterday), end: endOfLocalDay(yesterday) };
    }

    const current = getTimeframeRange(timeframe, now);
    if (!current) return null;

    const prevEnd = new Date(current.start.getTime() - 1);
    const duration = current.end.getTime() - current.start.getTime();
    const prevStart = new Date(prevEnd.getTime() - duration);

    return { start: prevStart, end: prevEnd };
}

export function isWithinTimeframe(dateIso: string, timeframe: TransactionTimeframe, now: Date = new Date()): boolean {
    if (timeframe === "all") return true;

    const date = new Date(dateIso);
    if (Number.isNaN(date.getTime())) return false;

    const range = getTimeframeRange(timeframe, now);
    if (!range) return true;

    return date >= range.start && date <= range.end;
}
