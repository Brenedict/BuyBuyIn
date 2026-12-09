import { useState } from "react";
import { Outlet } from "react-router";

import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import GeneralInput from "../../components/inputs/GeneralInput";
import SelectInput from "../../components/inputs/SelectInput";
import { PageHeader } from "../../components/PageHeader";
import { TABLE_CASHIER_TRANSACTIONS } from "../../TESTINGDATA/cashierTransactionData";

import useNavigatePage from "../../hooks/useNavigatePage";

import { ROUTES } from "../../routes/Routes";

import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

export function Cashier_Transactions() {
    const auditTotals = {
        totalSales: "125,430.00",
        totalTransactions: "248",
        totalDiscounts: "4,250.20",
        netSales: "121,180.00",
    };

    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const [summaryBy, setSummaryBy] = useState("closing-shift");

    const summaryCards = [
        { label: "Total Sales", value: `₱ ${auditTotals.totalSales}` },
        { label: "Total Transactions", value: auditTotals.totalTransactions },
        { label: "Total Discounts", value: `₱ ${auditTotals.totalDiscounts}` },
        { label: "Net Sales", value: `₱ ${auditTotals.netSales}` },
    ];

    const filterOptions = {
        "Closing Shift": "closing-shift",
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
                                        defaultValue={dateTo}
                                        onChange={(e) => setDateTo(e.target.value)}
                                    />
                                </div>
                                <Text weight="regular" size="medium" variant="black">
                                    to
                                </Text>
                                <div className="flex min-w-0 flex-1 [&>*]:w-full [&>*]:flex-1 [&>*]:overflow-hidden">
                                    <GeneralInput
                                        type="date"
                                        placeholder="MM/DD/YYYY"
                                        defaultValue={dateFrom}
                                        onChange={(e) => setDateFrom(e.target.value)}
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
                                Summary of Totals
                            </Text>
                        </div>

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
                            }}
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Date" />
                                <Table.Header text="Transactions" />
                                <Table.Header text="Total Sales" />
                                <Table.Header text="Discounts" />
                                <Table.Header text="Net Sales" />
                            </Table.Row>

                            {TABLE_CASHIER_TRANSACTIONS.map((row) => (
                                <Table.Row key={row.date}>
                                    <Table.Data text={row.date} />
                                    <Table.Data text={String(row.transactions)} />
                                    <Table.Data text={`₱ ${row.totalSales}`} />
                                    <Table.Data text={`₱ ${row.discounts}`} />
                                    <Table.Data text={`₱ ${row.netSales}`} />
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
