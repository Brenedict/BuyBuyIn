import { useEffect, useState } from "react";
import { Outlet } from "react-router";

import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import GeneralInput from "../../components/inputs/GeneralInput";
import SelectInput from "../../components/inputs/SelectInput";
import { PageHeader } from "../../components/PageHeader";
import { getCashierTransactionSummary, type TransactionSummaryResponse } from "../../api/transactionService";
import type { TransactionSummaryQueryType } from "@buybuyin/shared/schema/transaction";
import { formatMoney } from "../../utils/moneyUtils";

import useNavigatePage from "../../hooks/useNavigatePage";

import { ROUTES } from "../../routes/Routes";

import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

export type CashierTransactionsSummaryBy = TransactionSummaryQueryType["summaryBy"];

export type CashierTransactionsSummaryParams = {
    summaryBy: CashierTransactionsSummaryBy;
    from?: string;
    to?: string;
};

const summaryParamsMatch = (
    a: CashierTransactionsSummaryParams | null,
    b: CashierTransactionsSummaryParams | null
): boolean => !!a && !!b && a.summaryBy === b.summaryBy && a.from === b.from && a.to === b.to;

// Passed to the nested "view" popup via <Outlet> so it can reuse the summary
// this page already fetched instead of requesting the identical summary
// again. `summaryParams` records the params `summary` was actually loaded
// for, so the popup only reuses it when its own params match.
export type CashierTransactionsOutletContext = {
    summary: TransactionSummaryResponse | null;
    summaryParams: CashierTransactionsSummaryParams | null;
};

export function Cashier_Transactions() {
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [summaryBy, setSummaryBy] = useState<CashierTransactionsSummaryBy>("closing-shift");
    const [summary, setSummary] = useState<TransactionSummaryResponse | null>(null);
    const [loadedSummaryParams, setLoadedSummaryParams] = useState<CashierTransactionsSummaryParams | null>(null);
    // Loading/error below are derived from which params the last settled
    // fetch was for, instead of being set synchronously in the effect.
    const [settledSummaryParams, setSettledSummaryParams] = useState<CashierTransactionsSummaryParams | null>(null);
    const [summaryError, setSummaryError] = useState<{
        params: CashierTransactionsSummaryParams;
        message: string;
    } | null>(null);
    // Date inputs stay controlled by `dateFrom`/`dateTo`; only the refetch is
    // debounced so picking/typing a date range does not fire on every change.
    const [debouncedDateFrom, setDebouncedDateFrom] = useState("");
    const [debouncedDateTo, setDebouncedDateTo] = useState("");

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedDateFrom(dateFrom);
            setDebouncedDateTo(dateTo);
        }, 300);

        return () => window.clearTimeout(timer);
    }, [dateFrom, dateTo]);

    useEffect(() => {
        let active = true;
        const fetchParams: CashierTransactionsSummaryParams = {
            summaryBy,
            from: debouncedDateFrom || undefined,
            to: debouncedDateTo || undefined,
        };
        getCashierTransactionSummary(fetchParams)
            .then((result) => {
                if (active) {
                    setSummary(result);
                    setLoadedSummaryParams(fetchParams);
                }
            })
            .catch((error) => {
                if (active) {
                    setSummaryError({
                        params: fetchParams,
                        message: error instanceof Error ? error.message : "Unable to load sales summary.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledSummaryParams(fetchParams);
            });

        return () => {
            active = false;
        };
    }, [debouncedDateFrom, debouncedDateTo, summaryBy]);

    const currentSummaryParams: CashierTransactionsSummaryParams = {
        summaryBy,
        from: debouncedDateFrom || undefined,
        to: debouncedDateTo || undefined,
    };
    const isLoading = !summaryParamsMatch(settledSummaryParams, currentSummaryParams);
    const displayedSummaryError = summaryParamsMatch(summaryError?.params ?? null, currentSummaryParams)
        ? (summaryError?.message ?? "")
        : "";

    const totals = summary?.totals ?? { totalSales: 0, transactions: 0, discounts: 0, netSales: 0 };
    const currency = (amount: number) => `₱ ${formatMoney(amount)}`;
    const summaryCards = [
        { label: "Total Sales", value: currency(totals.totalSales) },
        { label: "Total Transactions", value: totals.transactions.toLocaleString() },
        { label: "Total Discounts", value: currency(totals.discounts) },
        { label: "Net Sales", value: currency(totals.netSales) },
    ];

    const filterOptions = {
        "Closing Shift (by time block)": "closing-shift",
        Day: "day",
        Cashier: "cashier",
    };

    const navigate = useNavigatePage();

    // VIEW always uses the current input values. If the debounced fetch for
    // them has not loaded yet, the popup's params won't match
    // `loadedSummaryParams` and it fetches the summary itself.
    const handleView = () => {
        const query = new URLSearchParams({ summaryBy });
        if (dateFrom) query.set("from", dateFrom);
        if (dateTo) query.set("to", dateTo);

        navigate(`${ROUTES.CASHIER.transactionsView}?${query.toString()}`);
    };

    const outletContext: CashierTransactionsOutletContext = { summary, summaryParams: loadedSummaryParams };

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <PageHeader headerText="Sales Summary" descriptionText="View total sales at any point in time." />

                <Card className="bg-off-white" isGlass={false} dropShadow={false}>
                    <Card.Body className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Text weight="bold" size="medium" variant="black">
                                Date Range
                            </Text>
                            <div className="flex flex-row items-center gap-4">
                                <div className="flex min-w-0 flex-1 [&>*]:w-full [&>*]:flex-1 [&>*]:overflow-hidden">
                                    <GeneralInput
                                        type="date"
                                        placeholder="MM/DD/YYYY"
                                        value={dateFrom}
                                        onChange={(e) => setDateFrom(e.target.value)}
                                    />
                                </div>
                                <Text weight="regular" size="medium" variant="black">
                                    to
                                </Text>
                                <div className="flex min-w-0 flex-1 [&>*]:w-full [&>*]:flex-1 [&>*]:overflow-hidden">
                                    <GeneralInput
                                        type="date"
                                        placeholder="MM/DD/YYYY"
                                        value={dateTo}
                                        onChange={(e) => setDateTo(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <Text weight="bold" size="medium" variant="black">
                                Summary By
                            </Text>
                            <div className="flex flex-row items-center gap-4">
                                <div className="flex min-w-0 flex-1 [&>*]:w-full [&>*]:flex-1">
                                    <SelectInput
                                        id="summaryBy"
                                        options={filterOptions}
                                        name="summaryBy"
                                        label=""
                                        disabled={false}
                                        hidden={false}
                                        defaultValue={summaryBy}
                                        onChange={(e) => setSummaryBy(e.target.value as CashierTransactionsSummaryBy)}
                                    ></SelectInput>
                                </div>
                                <Button
                                    type="button"
                                    variant="main"
                                    onClick={handleView}
                                    className="shrink-0"
                                    leftIcon={VisibilityOutlinedIcon}
                                >
                                    VIEW
                                </Button>
                            </div>
                        </div>
                    </Card.Body>
                </Card>

                <Card isGlass={false}>
                    <Card.Body className="flex flex-col gap-6">
                        <div className="flex flex-col gap-1">
                            <Text weight="extraBold" size="bigger" variant="crimson">
                                Audit Summary
                            </Text>
                            <Text weight="regular" size="medium" variant="black">
                                {summaryBy === "closing-shift"
                                    ? "Completed sales grouped by transaction time (Manila)"
                                    : "Summary of completed transactions"}
                            </Text>
                        </div>

                        {isLoading && <Text variant="brown">Loading summary...</Text>}
                        {displayedSummaryError && (
                            <Text variant="crimson" role="alert">
                                {displayedSummaryError}
                            </Text>
                        )}

                        <div className="flex flex-row justify-between gap-4">
                            {summaryCards.map((card) => (
                                <Card
                                    key={card.label}
                                    className="flex-1 bg-off-white p-4"
                                    isGlass={false}
                                    dropShadow={false}
                                    interactive
                                >
                                    <Card.Body className="flex flex-col items-center gap-2">
                                        <Text weight="regular" size="medium" variant="crimson">
                                            {card.label}
                                        </Text>
                                        <Text weight="extraBold" size="bigger" variant="crimson">
                                            {card.value}
                                        </Text>
                                    </Card.Body>
                                </Card>
                            ))}
                        </div>
                    </Card.Body>
                </Card>

                <Card isGlass={false}>
                    <Card.Header>
                        <Text size="big" weight="extraBold" variant="crimson">
                            Transactions
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <Table
                            rounded={false}
                            bordered={false}
                            pagination={{
                                maxItems: 6,
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Date" />
                                <Table.Header text="Transactions" />
                                <Table.Header text="Total Sales" />
                                <Table.Header text="Discounts" />
                                <Table.Header text="Net Sales" />
                            </Table.Row>

                            {(summary?.dailyRows ?? []).map((row) => (
                                <Table.Row key={row.label}>
                                    <Table.Data text={row.label} />
                                    <Table.Data text={String(row.transactions)} />
                                    <Table.Data text={currency(row.totalSales)} />
                                    <Table.Data text={currency(row.discounts)} />
                                    <Table.Data text={currency(row.netSales)} />
                                </Table.Row>
                            ))}
                        </Table>
                    </Card.Body>
                </Card>
            </Card.Body>

            <Outlet context={outletContext} />
        </Card>
    );
}

export default Cashier_Transactions;
