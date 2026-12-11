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
import { formatUserId } from "../../utils/formatId";
 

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

const DASHBOARD_COMPARISON_LABELS: Record<string, string> = {
    today: "From last day",
    lastweek: "From last week",
    lastmonth: "From last month",
    lasthalfyear: "From last 6 months",
    lastyear: "From last year",
};

export function NumberFormat(value: number, symbol?: string) {
    return `${symbol ?? ""} ${value.toLocaleString()}`;
}

function CategoryPill({ label }: { label: string }) {
    return (
        <div className="w-fit rounded-full px-4 py-1 text-small-description font-bold border border-slate-light text-slate-dark">
            {label}
        </div>
    );
}

export function BranchManager_Dashboard() {
    const data = useLoaderData<BranchManagerDashboardResponse>();
    const [searchParams, setSearchParams] = useSearchParams();
    const timeframe = searchParams.get("timeframe") ?? "today";
    const comparisonLabel = DASHBOARD_COMPARISON_LABELS[timeframe] ?? "From last day";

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
            <Card.Body className="ui-stagger flex flex-col gap-8 py-6 px-10">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                        <Text variant="crimson" size="large" weight="extraBold">
                            Dashboard
                        </Text>
                        <Text size="big" variant="brown" weight="light" className="min-w-0 break-words leading-snug">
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
                        comparisonLabel={comparisonLabel}
                    />
                    <AnalyticsCard
                        title="Average Order Value"
                        symbol="₱"
                        value={data.summary.averageOrderValue.value}
                        percentDifference={data.summary.averageOrderValue.percentDifference}
                        comparisonLabel={comparisonLabel}
                    />
                    <AnalyticsCard
                        title="Total Orders"
                        value={data.summary.totalOrders.value}
                        percentDifference={data.summary.totalOrders.percentDifference}
                        comparisonLabel={comparisonLabel}
                    />
                    <AnalyticsCard
                        title="Total Customers"
                        value={data.summary.totalCustomers.value}
                        percentDifference={data.summary.totalCustomers.percentDifference}
                        comparisonLabel={comparisonLabel}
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
                            {data.recentTransactions.map((transaction) => (
                                <Table.Row key={transaction.id}>
                                    <Table.Data text={transaction.transactionCode} wrapWords />
                                    <Table.Data text={transaction.cashierName} wrapWords />
                                    <Table.Data text={NumberFormat(transaction.quantity)} />
                                    <Table.Data text={NumberFormat(transaction.totalPrice, "₱")} />
                                    <Table.Data text={formatShortDate(new Date(transaction.dateofTransaction))} />
                                    <Table.Data>
                                        <div className="flex justify-center">
                                            <CategoryPill label={transaction.paymentMethod} />
                                        </div>
                                    </Table.Data>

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
                            ))}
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
                            {data.activeEmployees.map((employee) => (
                                <Table.Row key={employee.id}>
                                    <Table.Data text={formatUserId(employee.id)} />
                                    <Table.Data text={employee.name} />
                                    <Table.Data>
                                        <div className="flex justify-center">
                                            <CategoryPill label={employee.roleName} />
                                        </div>
                                    </Table.Data>
                                    <Table.Data text={NumberFormat(employee.totalSales, "₱")} />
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

export default BranchManager_Dashboard;
