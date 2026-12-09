// General Imports
import type { ChangeEvent } from "react";
import { Outlet, useLoaderData, useSearchParams } from "react-router";

// BuyBuyIn Shared Imports
import type { BranchManagerDashboardResponse } from "@buybuyin/shared/schema/dashboard";

// General Imports
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import Table from "../../components/Table";
import SelectInput from "../../components/inputs/SelectInput";
import { ActionButtons } from "../../components/partials/TablePartials";
import { AnalyticsCard, PerformanceCard, SalesOverviewCard } from "../../components/partials/DashboardPartials";
import { formatShortDate } from "../../utils/dateUtils";
import { type ChartColorName } from "../../utils/chartColors";
 

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";

// Routes & Utils
import { ROUTES } from "../../routes/Routes";

// Material UI Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

const SALES_OVERVIEW_PALETTE: ChartColorName[] = [
    "crimson",
    "brown",
    "sage",
    "burgundy",
    "sky",
    "sienna",
    "dusty-rose",
];

export function NumberFormat(value: number, symbol?: string) {
    return `${symbol ?? ""} ${value.toLocaleString()}`;
}

export function BranchManager_Dashboard() {
    const data = useLoaderData<BranchManagerDashboardResponse>();
    const [searchParams, setSearchParams] = useSearchParams();
    const timeframe = searchParams.get("timeframe") ?? "today";

    const handleTimeframeChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const next = new URLSearchParams(searchParams);
        if (e.target.value) {
            next.set("timeframe", e.target.value);
        } else {
            next.delete("timeframe");
        }
        setSearchParams(next);
    };

    const performanceDatasets = data.performance.datasets.map((dataset) => ({
        ...dataset,
        color: dataset.color as ChartColorName,
    }));

    const navigate = useNavigatePage();
    const handleView = (id: string | number) => () => {
        navigate(ROUTES.BRANCH_MANAGER.dashboardTransactionView(String(id)));
    };

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-8 py-6 px-10">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <Text variant="crimson" size="large" weight="extraBold">
                            Dashboard
                        </Text>
                        <Text size="big" variant="brown" weight="light" className="leading-snug">
                            Track branch sales, performance, and recent activity.
                        </Text>
                    </div>
                    <div className="w-fit">
                        <SelectInput
                            key={timeframe}
                            variant="button"
                            name="timeframe"
                            defaultValue={timeframe}
                            onChange={handleTimeframeChange}
                            className="border-0! py-1.5! text-normal! w-max"
                            options={{
                                Today: "today",
                                "Last Week": "lastweek",
                                "Last Month": "lastmonth",
                                "Last 6 Months": "lasthalfyear",
                                "Last Year": "lastyear",
                            }}
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-5">
                    <AnalyticsCard
                        title="Total Revenue"
                        symbol="₱"
                        value={data.summary.totalRevenue.value}
                        percentDifference={data.summary.totalRevenue.percentDifference}
                    />
                    <AnalyticsCard
                        title="Average Order Value"
                        symbol="₱"
                        value={data.summary.averageOrderValue.value}
                        percentDifference={data.summary.averageOrderValue.percentDifference}
                    />
                    <AnalyticsCard
                        title="Total Orders"
                        value={data.summary.totalOrders.value}
                        percentDifference={data.summary.totalOrders.percentDifference}
                    />
                    <AnalyticsCard
                        title="Total Customers"
                        value={data.summary.totalCustomers.value}
                        percentDifference={data.summary.totalCustomers.percentDifference}
                    />
                </div>

                <div className="flex min-w-0 gap-5">
                    <SalesOverviewCard
                        title="Sales Overview"
                        labels={data.salesOverview.labels}
                        data={data.salesOverview.data}
                        color={SALES_OVERVIEW_PALETTE}
                    />
                    <PerformanceCard
                        title="Performance"
                        labels={data.performance.labels}
                        datasets={performanceDatasets}
                    />
                </div>

                <Card isGlass={false}>
                    <Card.Body>
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Recent Transactions
                        </Text>
                    </Card.Body>

                    <Card.Body removePadding bordered={false}>
                        <Table
                            bordered={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 6,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="transaction_page"
                            rounded={false}
                            shadow
                            className="rounded-b-2xl"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Transaction ID" />
                                <Table.Header text="Cashier ID" />
                                <Table.Header text="Quantity" />
                                <Table.Header text="Price" />
                                <Table.Header text="Date" />
                                <Table.Header text="Payment Method" />
                                <Table.Header text="Action" />
                            </Table.Row>
                            {data.recentTransactions.length === 0 ? (
                                <Table.Row>
                                    <Table.Data text="No transactions yet." />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                </Table.Row>
                            ) : (
                                data.recentTransactions.map((transaction) => (
                                    <Table.Row key={transaction.id}>
                                        <Table.Data text={transaction.transactionCode} wrapWords />
                                        <Table.Data text={transaction.cashierName} wrapWords />
                                        <Table.Data text={NumberFormat(transaction.quantity)} />
                                        <Table.Data text={NumberFormat(transaction.totalPrice, "₱")} />
                                        <Table.Data text={formatShortDate(new Date(transaction.dateofTransaction))} />
                                        <Table.Data text={transaction.paymentMethod} />

                                        <Table.Data>
                                            <ActionButtons
                                                id={transaction.id}
                                                actions={[
                                                    {
                                                        text: "View",
                                                        variant: "secondary",
                                                        leftIcon: VisibilityOutlinedIcon,
                                                        handleClick: handleView,
                                                    },
                                                ]}
                                            />
                                        </Table.Data>
                                    </Table.Row>
                                ))
                            )}
                        </Table>
                    </Card.Body>
                </Card>

                <Card isGlass={false}>
                    <Card.Body>
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Active Employee
                        </Text>
                    </Card.Body>

                    <Card.Body removePadding bordered={false}>
                        <Table
                            bordered={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 6,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="employee_page"
                            rounded={false}
                            shadow
                            className="rounded-b-2xl"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="User ID" />
                                <Table.Header text="Name" />
                                <Table.Header text="Role Name" />
                                <Table.Header text="Total Sales" />
                            </Table.Row>
                            {data.activeEmployees.length === 0 ? (
                                <Table.Row>
                                    <Table.Data text="No active employees." />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                    <Table.Data text="" />
                                </Table.Row>
                            ) : (
                                data.activeEmployees.map((employee) => (
                                    <Table.Row key={employee.id}>
                                        <Table.Data text={String(employee.id)} />
                                        <Table.Data text={employee.name} />
                                        <Table.Data text={employee.roleName} />
                                        <Table.Data text={NumberFormat(employee.totalSales, "₱")} />
                                    </Table.Row>
                                ))
                            )}
                        </Table>
                    </Card.Body>
                </Card>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default BranchManager_Dashboard;
