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
import { formatMoney } from "../../utils/moneyUtils";

import useNavigatePage from "../../hooks/useNavigatePage";

import { ROUTES } from "../../routes/Routes";

import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

export function Cashier_Transactions() {
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [summaryBy, setSummaryBy] = useState("closing-shift");
    const [summary, setSummary] = useState<TransactionSummaryResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [summaryError, setSummaryError] = useState("");

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        setSummaryError("");
        getCashierTransactionSummary({ summaryBy, from: dateFrom || undefined, to: dateTo || undefined })
            .then((result) => {
                if (active) setSummary(result);
            })
            .catch((error) => {
                if (active) setSummaryError(error instanceof Error ? error.message : "Unable to load sales summary.");
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [dateFrom, dateTo, summaryBy]);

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

    const handleView = () => {
        const query = new URLSearchParams({ summaryBy });
        if (dateFrom) query.set("from", dateFrom);
        if (dateTo) query.set("to", dateTo);

        navigate(`${ROUTES.CASHIER.transactionsView}?${query.toString()}`);
    };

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
                                        onChange={(e) => setSummaryBy(e.target.value)}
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
                        {summaryError && (
                            <Text variant="crimson" role="alert">
                                {summaryError}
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

            <Outlet />
        </Card>
    );
}

export default Cashier_Transactions;
