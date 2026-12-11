import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";

import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import { Text } from "../../Text";

import useNavigatePage from "../../../hooks/useNavigatePage";

import { ROUTES } from "../../../routes/Routes";
import { formatMoney } from "../../../utils/moneyUtils";
import { formatFullDate } from "../../../utils/dateUtils";
import { getCashierTransactionSummary, type TransactionSummaryResponse } from "../../../api/transactionService";
import type { CashierTransactionsOutletContext } from "../../../pages/cashier/Cashier.Transactions";

const SUMMARY_BY_LABELS: Record<string, string> = {
    "closing-shift": "Shift by transaction time",
    day: "Day",
    cashier: "Cashier",
};

function formatDateParam(value: string | null): string | null {
    if (!value) return null;

    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;

    return formatFullDate(new Date(year, month - 1, day));
}

function formatDateRange(from: string | null, to: string | null): string {
    const start = formatDateParam(from);
    const end = formatDateParam(to);

    if (start && end) return `${start} - ${end}`;
    if (start) return `From ${start}`;
    if (end) return `Until ${end}`;
    return "All Dates";
}

function DetailLine({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex w-full items-baseline justify-between gap-3">
            <Text size="mediumSmall" font="ligconsolata" weight="bold" variant="maroon">
                {label}
            </Text>
            <Text size="mediumSmall" font="ligconsolata" weight="medium" variant="maroon" align="right">
                {value}
            </Text>
        </div>
    );
}

function SectionTitle({ children }: { children: string }) {
    return (
        <Text size="medium" weight="extraBold" variant="crimson" className="border-b border-maroon/30 pb-1">
            {children}
        </Text>
    );
}

export function SalesSummaryViewPopup() {
    const navigate = useNavigatePage();
    const [searchParams] = useSearchParams();
    const outletContext = useOutletContext<CashierTransactionsOutletContext | null>();

    const handleClose = () => navigate(ROUTES.CASHIER.transactions, true);

    const requestedSummaryBy = searchParams.get("summaryBy");
    const summaryBy =
        requestedSummaryBy === "day" || requestedSummaryBy === "cashier" || requestedSummaryBy === "closing-shift"
            ? requestedSummaryBy
            : "closing-shift";
    const summaryByLabel = SUMMARY_BY_LABELS[summaryBy];
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;

    // Reuse the summary the transactions page already fetched when it was
    // loaded for exactly these params; otherwise fetch it here (direct URL
    // entry, page data not loaded yet, or params changed in the meantime).
    const contextSummary =
        outletContext?.summary &&
        outletContext.summaryParams?.summaryBy === summaryBy &&
        outletContext.summaryParams.from === from &&
        outletContext.summaryParams.to === to
            ? outletContext.summary
            : null;

    // Fetched results are keyed by the params they were loaded for; loading
    // and error are derived from that key instead of being set synchronously
    // in the effect.
    const popupParamsKey = `${summaryBy}|${from ?? ""}|${to ?? ""}`;
    const [fetchedSummary, setFetchedSummary] = useState<{ key: string; summary: TransactionSummaryResponse } | null>(
        null
    );
    const [fetchError, setFetchError] = useState<{ key: string; message: string } | null>(null);
    const [settledFetchKey, setSettledFetchKey] = useState<string | null>(null);

    const summary = contextSummary ?? (fetchedSummary?.key === popupParamsKey ? fetchedSummary.summary : null);
    const error = contextSummary ? "" : fetchError?.key === popupParamsKey ? fetchError.message : "";
    const isLoading = !contextSummary && settledFetchKey !== popupParamsKey;

    useEffect(() => {
        if (contextSummary) return;

        let active = true;
        getCashierTransactionSummary({ summaryBy, from, to })
            .then((result) => {
                if (active) setFetchedSummary({ key: popupParamsKey, summary: result });
            })
            .catch((loadError) => {
                if (active) {
                    setFetchError({
                        key: popupParamsKey,
                        message: loadError instanceof Error ? loadError.message : "Unable to load sales summary.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledFetchKey(popupParamsKey);
            });

        return () => {
            active = false;
        };
    }, [contextSummary, popupParamsKey, summaryBy, from, to]);

    const totals = summary?.totals ?? { transactions: 0, totalSales: 0, discounts: 0, netSales: 0 };
    const groups = summary?.groups ?? [];

    return (
        <PopUp
            title="SALES SUMMARY"
            subtitle={formatDateRange(searchParams.get("from"), searchParams.get("to"))}
            size="md"
            handleCloseProp={handleClose}
        >
            <div className="flex flex-col gap-5 py-2" data-no-drag>
                {isLoading && <Text variant="brown">Loading summary...</Text>}
                {error && (
                    <Text variant="crimson" role="alert">
                        {error}
                    </Text>
                )}
                {/* Net Sales */}
                <div className="flex flex-col items-center">
                    <Text size="mediumBig" weight="bold" variant="maroon" align="center">
                        NET SALES
                    </Text>
                    <Text size="large" weight="extraBold" variant="maroon" align="center">
                        {`PHP ${formatMoney(totals.netSales)}`}
                    </Text>
                    <Text size="mediumSmall" font="ligconsolata" weight="medium" variant="maroon" align="center">
                        {`[ SUMMARY BY: ${summaryByLabel.toUpperCase()} ]`}
                    </Text>
                </div>

                {/* Totals */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>Totals</SectionTitle>
                    <DetailLine label="TOTAL SALES:" value={`PHP ${formatMoney(totals.totalSales)}`} />
                    <DetailLine label="TRANSACTIONS:" value={totals.transactions.toLocaleString()} />
                    <DetailLine label="DISCOUNTS:" value={`PHP ${formatMoney(totals.discounts)}`} />
                    <DetailLine label="NET SALES:" value={`PHP ${formatMoney(totals.netSales)}`} />
                </div>

                {/* Breakdown based on the selected "Summary By" */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>{`By ${summaryByLabel}`}</SectionTitle>
                    {groups.length
                        ? groups.map((group) => (
                              <DetailLine
                                  key={group.label}
                                  label={`${group.label} (${group.transactions})`}
                                  value={`PHP ${formatMoney(group.netSales)}`}
                              />
                          ))
                        : !isLoading && (
                              <Text size="small" variant="brown">
                                  No completed sales in this date range.
                              </Text>
                          )}
                </div>

                {/* Payment Methods */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>Payment Methods</SectionTitle>
                    {(summary?.payments ?? []).map((payment) => (
                        <DetailLine
                            key={payment.method}
                            label={`${payment.method.toUpperCase()}:`}
                            value={`PHP ${formatMoney(payment.amount)}`}
                        />
                    ))}
                </div>
            </div>

            <div className="flex w-full gap-2 pt-4">
                <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                    CLOSE
                </Button>
            </div>
        </PopUp>
    );
}
