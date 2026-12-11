import { Card } from "../Card";
import { BarChart, LineChart } from "../Charts";
import { Text } from "../Text";
import {
    buildSalesOverviewData,
    buildPerformanceData,
    buildInterBranchData,
    salesOverviewOptions,
    performanceOptions,
    interBranchOptions,
    NumberFormat,
    type ChartColorName,
} from "../../utils/chartConfigs";
import { getChartColor } from "../../utils/chartColors";

// Material UI Icons
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";

// ------------------------ INTERFACES ----------------------------
interface AnalyticsCardProps {
    title: string;
    symbol?: string;
    value: number;
    percentDifference: number;
    comparisonLabel?: string;
}

interface SalesOverviewCardProps {
    title?: string;
    labels: string[];
    data: number[];
    color?: ChartColorName | ChartColorName[];
}

interface PerformanceCardProps {
    title?: string;
    labels: string[];
    datasets: Array<{ label: string; data: number[]; color: ChartColorName }>;
}

interface InterBranchPerformanceCardProps {
    title?: string;
    labels: string[];
    data: number[];
    color?: ChartColorName | ChartColorName[];
}

interface BranchLegendCardProps {
    branches?: Array<{ name: string; color: ChartColorName }>;
}

// ------------------------ COMPONENTS ----------------------------
export function SalesOverviewCard({
    title = "Sales Overview",
    labels,
    data,
    color = "brown",
}: SalesOverviewCardProps) {
    const chartData = buildSalesOverviewData(labels, data, "Total Sales", color);
    return (
        <Card className="flex-1 min-w-0" isGlass={false}>
            <Card.Header>
                <Text variant="crimson" size="bigger" weight="extraBold">
                    {title}
                </Text>
            </Card.Header>
            <Card.Body className="py-4 px-6">
                <BarChart
                    data={chartData}
                    options={salesOverviewOptions}
                    wrapperClassName="relative w-full h-[300px]"
                />
            </Card.Body>
        </Card>
    );
}

export function PerformanceCard({
    title = "Performance",
    labels,
    datasets,
}: PerformanceCardProps) {
    const chartData = buildPerformanceData(labels, datasets);
    return (
        <Card className="flex-1 min-w-0" isGlass={false}>
            <Card.Header>
                <Text variant="crimson" size="bigger" weight="extraBold">
                    {title}
                </Text>
            </Card.Header>
            <Card.Body className="py-4 px-6">
                <LineChart
                    data={chartData}
                    options={performanceOptions}
                    wrapperClassName="relative w-full h-[300px]"
                />
            </Card.Body>
        </Card>
    );
}

export function InterBranchPerformanceCard({
    title = "Inter-branch Performance",
    labels,
    data,
    color = "crimson",
}: InterBranchPerformanceCardProps) {
    const chartData = buildInterBranchData(labels, data, "Performance", color);
    return (
        <Card className="flex-1 min-w-0" isGlass={false}>
            <Card.Header>
                <Text variant="crimson" size="bigger" weight="extraBold">
                    {title}
                </Text>
            </Card.Header>
            <Card.Body className="py-4 px-6">
                <BarChart
                    data={chartData}
                    options={interBranchOptions}
                    wrapperClassName="relative w-full h-[300px]"
                />
            </Card.Body>
        </Card>
    );
}

export function BranchLegendCard({ branches }: BranchLegendCardProps) {
    const branchData = branches ?? [
        { name: "Sta. Mesa", color: "sage" },
        { name: "Pasay", color: "burgundy" },
        { name: "San Juan", color: "sky" },
        { name: "Pasig", color: "dusty-rose" },
        { name: "Quezon City", color: "sienna" },
    ];
    return (
        <Card className="w-50 min-w-0" isGlass={false}>
            <Card.Body className="flex flex-col gap-3 py-4 px-4">
                <Text size="description" weight="bold" variant="slate-dark" className="mb-1">
                    Branches
                </Text>
                {branchData.map((branch) => (
                    <div key={branch.name} className="flex items-center gap-3">
                        <div
                            className="w-5 h-5 rounded ring-1 ring-slate-dark"
                            style={{ backgroundColor: getChartColor(branch.color).bg }}
                        />
                        <Text size="normal" variant="slate-dark">
                            {branch.name}
                        </Text>
                    </div>
                ))}
            </Card.Body>
        </Card>
    );
}

export function AnalyticsCard({
    title,
    value,
    percentDifference,
    symbol,
    comparisonLabel = "From last day",
}: AnalyticsCardProps) {
    const isPositive = percentDifference > 0;
    const TrendIcon = isPositive ? TrendingUpIcon : TrendingDownIcon;
    const noChangeLabel = comparisonLabel.toLowerCase().startsWith("from ")
        ? comparisonLabel.charAt(0).toLowerCase() + comparisonLabel.slice(1)
        : comparisonLabel;

    return (
        <Card className="grow ui-surface-transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:hover:translate-y-0" isGlass={false} interactive>
            <Card.Body className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                    <Text className="uppercase tracking-[0.04em]" size="description" variant="slate-dark">
                        {title}
                    </Text>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-crimson/10">
                        <TrendIcon className="text-crimson!" fontSize="small" />
                    </div>
                </div>
                <Text size="large" weight="extraBold" className="leading-none">
                    {NumberFormat(value, symbol)}
                </Text>
                {percentDifference !== 0 ? (
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-cream px-2 py-1">
                            <Text size="small" weight="bold" variant="crimson">
                                {isPositive ? "+" : ""}
                                {percentDifference}%
                            </Text>
                        </span>
                        <Text size="description" variant="slate-dark">
                            {comparisonLabel}
                        </Text>
                    </div>
                ) : (
                    <Text size="description" variant="slate-dark">
                        {`No change ${noChangeLabel}`}
                    </Text>
                )}
            </Card.Body>
        </Card>
    );
}