// BuyBuyin Shared Imports
import { TransactionStatusType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/browser";
import type {
    BranchManagerDashboardResponse,
    DashboardQueryType,
    DashboardSummaryMetric,
    DashboardTimeframe,
    HqAdminDashboardResponse,
} from "@buybuyin/shared/schema/dashboard";

// Models
import DashboardModel, { type DashboardSalesRow, type DashboardTransactionRow } from "../models/dashboard.model";

// Utils
import { HttpError } from "../utils/error.util";

// ----------------------------- TYPES -----------------------------------------------------

type Requestor = Pick<User, "id" | "role" | "businessId" | "branchId">;

type DateRange = {
    startDate: Date;
    endDate: Date;
    previousStartDate: Date;
    previousEndDate: Date;
};

type Bucket = {
    label: string;
    start: Date;
    end: Date;
};

const CHART_COLORS = ["sage", "burgundy", "sky", "dusty-rose", "sienna", "crimson", "brown"] as const;

// ----------------------------- PRIVATE FUNCTIONS -----------------------------------------

const resolveBranchId = (requestor: Requestor): number => {
    if (requestor.branchId === null || requestor.branchId === undefined) {
        throw new HttpError(403, "User is not attached to a branch");
    }

    return requestor.branchId;
};

const resolveBusinessId = (requestor: Requestor): number => {
    if (requestor.businessId === null || requestor.businessId === undefined) {
        throw new HttpError(403, "User is not attached to a business");
    }

    return requestor.businessId;
};

const startOfDay = (date: Date): Date => {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
};

const startOfMonth = (date: Date): Date => {
    return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
};

const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

const addMonths = (date: Date, months: number): Date => {
    return new Date(date.getFullYear(), date.getMonth() + months, 1, 0, 0, 0, 0);
};

const getDateRange = (timeframe: DashboardTimeframe): DateRange => {
    const now = new Date();
    const endDate = now;

    switch (timeframe) {
        case "today": {
            const startDate = startOfDay(now);
            const previousStartDate = addDays(startDate, -1);
            return { startDate, endDate, previousStartDate, previousEndDate: startDate };
        }
        case "lastweek": {
            const startDate = startOfDay(addDays(now, -6));
            const previousEndDate = startDate;
            const previousStartDate = addDays(startDate, -7);
            return { startDate, endDate, previousStartDate, previousEndDate };
        }
        case "lastmonth": {
            const startDate = startOfDay(addDays(now, -29));
            const previousEndDate = startDate;
            const previousStartDate = addDays(startDate, -30);
            return { startDate, endDate, previousStartDate, previousEndDate };
        }
        case "lasthalfyear": {
            const startDate = startOfMonth(addMonths(now, -5));
            const previousEndDate = startDate;
            const previousStartDate = startOfMonth(addMonths(startDate, -6));
            return { startDate, endDate, previousStartDate, previousEndDate };
        }
        case "lastyear": {
            const startDate = startOfMonth(addMonths(now, -11));
            const previousEndDate = startDate;
            const previousStartDate = startOfMonth(addMonths(startDate, -12));
            return { startDate, endDate, previousStartDate, previousEndDate };
        }
        default: {
            const exhaustiveCheck: never = timeframe;
            throw new HttpError(400, `Unsupported dashboard timeframe: ${String(exhaustiveCheck)}`);
        }
    }
};

const formatHourLabel = (hour: number): string => {
    const suffix = hour >= 12 ? "PM" : "AM";
    const normalized = hour % 12 === 0 ? 12 : hour % 12;
    return `${normalized}${suffix}`;
};

const formatDayLabel = (date: Date): string => {
    return date.toLocaleDateString("en-US", { weekday: "short" });
};

const formatMonthDayLabel = (date: Date): string => {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const formatMonthLabel = (date: Date): string => {
    return date.toLocaleDateString("en-US", { month: "short" });
};

const getBuckets = (timeframe: DashboardTimeframe, range: DateRange): Bucket[] => {
    const { startDate } = range;

    switch (timeframe) {
        case "today": {
            const dayStart = startOfDay(startDate);
            const buckets: Bucket[] = [];
            for (let hour = 0; hour < 24; hour += 4) {
                const start = new Date(dayStart);
                start.setHours(hour, 0, 0, 0);
                const end = new Date(dayStart);
                end.setHours(hour + 4, 0, 0, 0);
                buckets.push({ label: formatHourLabel(hour), start, end });
            }
            return buckets;
        }
        case "lastweek": {
            const buckets: Bucket[] = [];
            for (let i = 0; i < 7; i++) {
                const start = startOfDay(addDays(startDate, i));
                const end = addDays(start, 1);
                buckets.push({ label: formatDayLabel(start), start, end });
            }
            return buckets;
        }
        case "lastmonth": {
            const buckets: Bucket[] = [];
            for (let i = 0; i < 30; i++) {
                const start = startOfDay(addDays(startDate, i));
                const end = addDays(start, 1);
                buckets.push({ label: formatMonthDayLabel(start), start, end });
            }
            return buckets;
        }
        case "lasthalfyear": {
            const buckets: Bucket[] = [];
            for (let i = 0; i < 6; i++) {
                const start = startOfMonth(addMonths(startDate, i));
                const end = startOfMonth(addMonths(startDate, i + 1));
                buckets.push({ label: formatMonthLabel(start), start, end });
            }
            return buckets;
        }
        case "lastyear": {
            const buckets: Bucket[] = [];
            for (let i = 0; i < 12; i++) {
                const start = startOfMonth(addMonths(startDate, i));
                const end = startOfMonth(addMonths(startDate, i + 1));
                buckets.push({ label: formatMonthLabel(start), start, end });
            }
            return buckets;
        }
        default: {
            const exhaustiveCheck: never = timeframe;
            throw new HttpError(400, `Unsupported dashboard timeframe: ${String(exhaustiveCheck)}`);
        }
    }
};

const sumSalesInBucket = (rows: DashboardSalesRow[], bucket: Bucket): number => {
    return rows
        .filter((row) => row.dateofTransaction >= bucket.start && row.dateofTransaction < bucket.end)
        .reduce((sum, row) => sum + row.totalPrice, 0);
};

const roundCurrency = (value: number): number => {
    return Math.round(value * 100) / 100;
};

const getPercentDifference = (current: number, previous: number): number => {
    if (previous === 0) {
        return current === 0 ? 0 : 100;
    }

    return roundCurrency(((current - previous) / Math.abs(previous)) * 100);
};

const buildMetric = (current: number, previous: number): DashboardSummaryMetric => {
    return {
        value: roundCurrency(current),
        percentDifference: getPercentDifference(current, previous),
    };
};

const formatTransactionCode = (id: number): string => {
    return `TXN-${String(id).padStart(4, "0")}`;
};

const formatUserName = (user: { firstName: string; lastName: string } | null): string => {
    if (!user) {
        return "Unknown";
    }

    return `${user.firstName} ${user.lastName}`.trim();
};

const getCompletedRangeWhere = (startDate: Date, endDate: Date) => ({
    status: TransactionStatusType.COMPLETE,
    dateofTransaction: { gte: startDate, lte: endDate },
});

const getSummaryMetrics = async (scope: { branchId?: number; branchIds?: number[] }, range: DateRange) => {
    const scopeWhere =
        scope.branchId !== undefined
            ? { branchId: scope.branchId }
            : { branchId: { in: scope.branchIds ?? [] } };

    const currentWhere = { ...scopeWhere, ...getCompletedRangeWhere(range.startDate, range.endDate) };
    const previousWhere = { ...scopeWhere, ...getCompletedRangeWhere(range.previousStartDate, range.previousEndDate) };

    const [currentAgg, previousAgg, currentCustomers, previousCustomers] = await Promise.all([
        DashboardModel.aggregateTransactions(currentWhere),
        DashboardModel.aggregateTransactions(previousWhere),
        DashboardModel.getDistinctCustomerCount(currentWhere),
        DashboardModel.getDistinctCustomerCount(previousWhere),
    ]);

    const currentRevenue = currentAgg._sum.totalPrice ?? 0;
    const previousRevenue = previousAgg._sum.totalPrice ?? 0;
    const currentOrders = currentAgg._count._all;
    const previousOrders = previousAgg._count._all;
    const currentAverage = currentOrders === 0 ? 0 : currentRevenue / currentOrders;
    const previousAverage = previousOrders === 0 ? 0 : previousRevenue / previousOrders;

    return {
        totalRevenue: buildMetric(currentRevenue, previousRevenue),
        averageOrderValue: buildMetric(currentAverage, previousAverage),
        totalOrders: buildMetric(currentOrders, previousOrders),
        totalCustomers: buildMetric(currentCustomers, previousCustomers),
    };
};

const mapRecentTransactions = (rows: DashboardTransactionRow[]) => {
    return rows.map((row) => ({
        id: row.id,
        transactionCode: formatTransactionCode(row.id),
        cashierName: formatUserName(row.user),
        quantity: row.transactionItems.reduce((sum, item) => sum + item.quantity, 0),
        totalPrice: roundCurrency(row.totalPrice),
        dateofTransaction: row.dateofTransaction.toISOString(),
        paymentMethod: row.paymentMethod,
    }));
};

// ----------------------------- PUBLIC FUNCTIONS ------------------------------------------

export default {
    resolveBranchId,
    resolveBusinessId,

    async getBranchManagerDashboard(
        requestor: Requestor,
        query: DashboardQueryType
    ): Promise<BranchManagerDashboardResponse> {
        const branchId = resolveBranchId(requestor);
        const range = getDateRange(query.timeframe);
        const buckets = getBuckets(query.timeframe, range);

        const [summary, salesRows, recentRows, activeEmployees, employeeSales] = await Promise.all([
            getSummaryMetrics({ branchId }, range),
            DashboardModel.getSalesTransactions({
                branchId,
                ...getCompletedRangeWhere(range.startDate, range.endDate),
            }),
            DashboardModel.getRecentTransactions({ branchId }, 10),
            DashboardModel.getActiveEmployees(branchId),
            DashboardModel.getEmployeeSalesTotals(branchId, range.startDate, range.endDate),
        ]);

        const salesData = buckets.map((bucket) => roundCurrency(sumSalesInBucket(salesRows, bucket)));
        const employeeSalesMap = new Map<number, number>();
        for (const row of employeeSales) {
            if (row.userId !== null) {
                employeeSalesMap.set(row.userId, row._sum.totalPrice ?? 0);
            }
        }

        return {
            summary,
            salesOverview: {
                labels: buckets.map((bucket) => bucket.label),
                data: salesData,
            },
            performance: {
                labels: buckets.map((bucket) => bucket.label),
                datasets: [
                    {
                        label: "This Branch",
                        data: salesData,
                        color: "crimson",
                    },
                ],
            },
            recentTransactions: mapRecentTransactions(recentRows),
            activeEmployees: activeEmployees.map((employee) => ({
                id: employee.id,
                name: formatUserName(employee),
                roleName: employee.role,
                totalSales: roundCurrency(employeeSalesMap.get(employee.id) ?? 0),
            })),
        };
    },

    async getHqAdminDashboard(requestor: Requestor, query: DashboardQueryType): Promise<HqAdminDashboardResponse> {
        const businessId = resolveBusinessId(requestor);
        const range = getDateRange(query.timeframe);
        const buckets = getBuckets(query.timeframe, range);

        const [branches, salesRows, employeeCounts] = await Promise.all([
            DashboardModel.getBranchesForBusiness(businessId),
            DashboardModel.getSalesTransactions({
                branch: { businessId },
                ...getCompletedRangeWhere(range.startDate, range.endDate),
            }),
            DashboardModel.getBranchEmployeeCounts(businessId),
        ]);

        const branchIds = branches.map((branch) => branch.id);
        const summary = await getSummaryMetrics({ branchIds }, range);

        const employeeCountMap = new Map<number, number>();
        for (const row of employeeCounts) {
            if (row.branchId !== null) {
                employeeCountMap.set(row.branchId, row._count._all);
            }
        }

        const branchRows = branches.map((branch, index) => {
            const rows = salesRows.filter((row) => row.branchId === branch.id);
            const totalSales = roundCurrency(rows.reduce((sum, row) => sum + row.totalPrice, 0));
            const color = CHART_COLORS[index % CHART_COLORS.length] ?? "crimson";
            const branchName = branch.location || `Branch ${branch.id}`;

            return {
                id: branch.id,
                branchName,
                location: `Branch #${branch.id}`,
                employees: employeeCountMap.get(branch.id) ?? 0,
                totalSales,
                color,
                bucketData: buckets.map((bucket) => roundCurrency(sumSalesInBucket(rows, bucket))),
            };
        });

        return {
            summary,
            salesOverview: {
                labels: branchRows.map((branch) => branch.branchName),
                data: branchRows.map((branch) => branch.totalSales),
            },
            performance: {
                labels: buckets.map((bucket) => bucket.label),
                datasets: branchRows.map((branch) => ({
                    label: branch.branchName,
                    data: branch.bucketData,
                    color: branch.color,
                })),
            },
            interBranchPerformance: {
                labels: branchRows.map((branch) => branch.branchName),
                data: branchRows.map((branch) => branch.totalSales),
            },
            branches: branchRows.map(({ color: _color, bucketData: _bucketData, ...branch }) => branch),
            branchLegend: branchRows.map((branch) => ({ name: branch.branchName, color: branch.color })),
        };
    },
};
