// General Imports
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import Table from "../../components/Table";
import {
    TABLE_BRANCHES,
    SALES_OVERVIEW_LABELS,
    PERFORMANCE_LABELS,
    INTER_BRANCH_PERFORMANCE_LABELS,
    PERFORMANCE_DATA,
    INTER_BRANCH_PERFORMANCE_DATA,
    BRANCH_LEGEND,
} from "../../TESTINGDATA/branchData";
import { type ChartColorName } from "../../utils/chartColors";
import SelectInput from "../../components/inputs/SelectInput";
import { PrimarySecondaryText } from "../../components/partials/TablePartials";
import {
    AnalyticsCard,
    BranchLegendCard,
    InterBranchPerformanceCard,
    PerformanceCard,
    SalesOverviewCard,
} from "../../components/partials/DashboardPartials";
import { useFormSearchParams } from "../../hooks/useFormSearchParams";
import { Outlet } from "react-router";

export function NumberFormat(value: number, symbol?: string) {
    return `${symbol ?? ""} ${value.toLocaleString()}`;
}

export function HQ_Dashboard() {
    const { values, handleChange } = useFormSearchParams({ timeframe: "Today" });

    const salesDataLabels = SALES_OVERVIEW_LABELS;
    const salesData = TABLE_BRANCHES.map((branch) => branch.totalSales);

    const performanceLabels = PERFORMANCE_LABELS;
    const performanceDatasets = PERFORMANCE_DATA.map((branch) => {
        const legendEntry = BRANCH_LEGEND.find((l) => l.name === branch.label);
        return {
            label: branch.label,
            data: branch.data,
            color: (legendEntry?.color ?? "crimson") as ChartColorName,
        };
    });

    const interBranchLabels = INTER_BRANCH_PERFORMANCE_LABELS;
    const interBranchData = INTER_BRANCH_PERFORMANCE_DATA;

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
                            variant="button"
                            name="timeframe"
                            defaultValue={values.timeframe}
                            onChange={handleChange}
                            className="border-0! py-1.5! text-normal!"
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
                    <AnalyticsCard title="Total Revenue" symbol="₱" value={384250.0} percentDifference={10} />
                    <AnalyticsCard title="Average Order Value" symbol="₱" value={1568.37} percentDifference={12.3} />
                    <AnalyticsCard title="Total Orders" value={4321} percentDifference={10} />
                    <AnalyticsCard title="Total Customers" value={1234} percentDifference={10} />
                </div>

                <div className="flex flex-col gap-6">
                    <div className="flex min-w-0 gap-5">
                        <SalesOverviewCard title="Sales Overview" labels={salesDataLabels} data={salesData} />
                        <PerformanceCard
                            title="Performance"
                            labels={performanceLabels}
                            datasets={performanceDatasets}
                        />
                    </div>
                    <div className="flex min-w-0 gap-5">
                        <BranchLegendCard branches={BRANCH_LEGEND} />
                        <InterBranchPerformanceCard
                            title="Inter-branch Performance"
                            labels={interBranchLabels}
                            data={interBranchData}
                        />
                    </div>
                </div>

                <Card isGlass={false}>
                    <Card.Body>
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Branches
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
                            rounded={false}
                            shadow
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Branch ID" />
                                <Table.Header text="Location" />
                                <Table.Header text="No. of Employees" />
                                <Table.Header text="Total Sales" />
                            </Table.Row>
                            {TABLE_BRANCHES.map((branch, index) => (
                                <Table.Row key={index}>
                                    <Table.Data text={branch.branchId} />
                                    <Table.Data>
                                        <PrimarySecondaryText
                                            primary={branch.location}
                                            secondary={branch.subLocation}
                                        />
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
