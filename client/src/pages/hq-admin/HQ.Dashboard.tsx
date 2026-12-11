// General Imports
import { useState, type ChangeEvent } from "react";
import { Outlet, useLoaderData, useSearchParams } from "react-router";

// BuyBuyIn Shared Imports
import type { HqAdminDashboardResponse } from "@buybuyin/shared/schema/dashboard";

// General Imports
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import Table from "../../components/Table";
import SelectInput from "../../components/inputs/SelectInput";
import { PrimarySecondaryText } from "../../components/partials/TablePartials";
import {
    AnalyticsCard,
    BranchLegendCard,
    InterBranchPerformanceCard,
    PerformanceCard,
    SalesOverviewCard,
} from "../../components/partials/DashboardPartials";
import { TableFilterBar } from "../../components/TableFilterBar";
import { type ChartColorName } from "../../utils/chartColors";
import { formatBranchId } from "../../utils/formatId";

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

export function HQ_Dashboard() {
    const data = useLoaderData<HqAdminDashboardResponse>();
    const [searchParams, setSearchParams] = useSearchParams();
    const timeframe = searchParams.get("timeframe") ?? "today";
    const comparisonLabel = DASHBOARD_COMPARISON_LABELS[timeframe] ?? "From last day";

    const [searchBranch, setSearchBranch] = useState("");
    const [locationFilter, setLocationFilter] = useState("All Locations");
    const [employeeFilter, setEmployeeFilter] = useState("All Employees");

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

    const branchLegend = data.branchLegend.map((branch) => ({
        ...branch,
        color: branch.color as ChartColorName,
    }));

    const uniqueLocations = Array.from(new Set(data.branches.map((branch) => branch.location)));

    const filteredBranches = data.branches.filter((branch) => {
        const matchesSearch = `${branch.id} ${branch.branchName} ${branch.location}`
            .toLowerCase()
            .includes(searchBranch.toLowerCase());

        const matchesLocation = locationFilter === "All Locations" || branch.location === locationFilter;

        const matchesEmployees =
            employeeFilter === "All Employees" ||
            (employeeFilter === "1-10" && branch.employees >= 1 && branch.employees <= 10) ||
            (employeeFilter === "11-20" && branch.employees >= 11 && branch.employees <= 20) ||
            (employeeFilter === "21-30" && branch.employees >= 21 && branch.employees <= 30) ||
            (employeeFilter === "31-40" && branch.employees >= 31 && branch.employees <= 40) ||
            (employeeFilter === "41+" && branch.employees >= 41);

        return matchesSearch && matchesLocation && matchesEmployees;
    });

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-8 py-6 px-10">
                <div className="flex flex-wrap items-end justify-between gap-4 ">
                    <div className="space-y-1 ui-animate-fade-up">
                        <Text variant="crimson" size="large" weight="extraBold">
                            Dashboard
                        </Text>
                        <Text size="big" variant="brown" weight="light" className="leading-snug">
                            Monitor company-wide performance across branches.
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

                <div className="flex flex-col gap-6">
                    <div className="flex min-w-0 gap-5">
                        <SalesOverviewCard
                            title="Sales Overview"
                            labels={data.salesOverview.labels}
                            data={data.salesOverview.data}
                            color={branchLegend.map((branch) => branch.color)}
                        />
                        <PerformanceCard
                            title="Performance"
                            labels={data.performance.labels}
                            datasets={performanceDatasets}
                        />
                    </div>
                    <div className="flex min-w-0 gap-5">
                        <BranchLegendCard branches={branchLegend} />
                        <InterBranchPerformanceCard
                            title="Inter-branch Performance"
                            labels={data.interBranchPerformance.labels}
                            data={data.interBranchPerformance.data}
                            color={branchLegend.map((branch) => branch.color)}
                        />
                    </div>
                </div>

                <Card isGlass={false}>
                    <Card.Body className="border-b border-brown/20 px-6 py-4">
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Branches
                        </Text>
                    </Card.Body>

                    {/* TABLE FILTER */}
                    <Card.Body>
                        <TableFilterBar
                            isComplex={false}
                            searchValue={searchBranch}
                            onSearchChange={(e) => setSearchBranch(e.target.value)}
                            searchPlaceholder="Search branch ID or location..."
                            filters={
                                <>
                                    <div className="w-48">
                                        <SelectInput
                                            name="locationFilter"
                                            defaultValue={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                            className="py-1!"
                                            options={{
                                                "All Locations": "All Locations",
                                                ...Object.fromEntries(
                                                    uniqueLocations.map((location) => [location, location])
                                                ),
                                            }}
                                        />
                                    </div>

                                    <div className="w-48">
                                        <SelectInput
                                            name="employeeFilter"
                                            defaultValue={employeeFilter}
                                            onChange={(e) => setEmployeeFilter(e.target.value)}
                                            className="py-1!"
                                            options={{
                                                "All Employees": "All Employees",
                                                "1–10 Employees": "1-10",
                                                "11–20 Employees": "11-20",
                                                "21–30 Employees": "21-30",
                                                "31–40 Employees": "31-40",
                                                "41+ Employees": "41+",
                                            }}
                                        />
                                    </div>
                                </>
                            }
                        />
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
                            rounded={false}
                            shadow
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Branch ID" />
                                <Table.Header text="Location" />
                                <Table.Header text="No. of Employees" />
                                <Table.Header text="Total Sales" />
                            </Table.Row>
                            {filteredBranches.map((branch) => (
                                <Table.Row key={branch.id}>
                                    <Table.Data text={formatBranchId(branch.id)} />
                                    <Table.Data>
                                        <PrimarySecondaryText primary={branch.branchName} secondary={branch.location} />
                                    </Table.Data>
                                    <Table.Data text={String(branch.employees)} />
                                    <Table.Data text={NumberFormat(branch.totalSales, "₱")} />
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

export default HQ_Dashboard;
