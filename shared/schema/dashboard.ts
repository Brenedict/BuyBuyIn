// General Imports
import { z } from "zod";

// ----------------------------- QUERY SCHEMAS ---------------------------------------------

export const DashboardTimeframeSchema = z.enum(["today", "lastweek", "lastmonth", "lasthalfyear", "lastyear"]);

export const DashboardQuerySchema = z.object({
    timeframe: DashboardTimeframeSchema.default("today"),
});

// ----------------------------- TYPES -----------------------------------------------------

export type DashboardTimeframe = z.infer<typeof DashboardTimeframeSchema>;
export type DashboardQueryType = z.infer<typeof DashboardQuerySchema>;

export type DashboardSummaryMetric = { value: number; percentDifference: number };

export type BranchManagerDashboardResponse = {
    summary: {
        totalRevenue: DashboardSummaryMetric;
        averageOrderValue: DashboardSummaryMetric;
        totalOrders: DashboardSummaryMetric;
        totalCustomers: DashboardSummaryMetric;
    };
    salesOverview: { labels: string[]; data: number[] };
    performance: { labels: string[]; datasets: Array<{ label: string; data: number[]; color: string }> };
    recentTransactions: Array<{
        id: number;
        transactionCode: string;
        cashierName: string;
        quantity: number;
        totalPrice: number;
        dateofTransaction: string;
        paymentMethod: "CASH" | "ECASH" | "CARD";
    }>;
    activeEmployees: Array<{
        id: number;
        name: string;
        roleName: string;
        totalSales: number;
    }>;
};

export type HqAdminDashboardResponse = {
    summary: {
        totalRevenue: DashboardSummaryMetric;
        averageOrderValue: DashboardSummaryMetric;
        totalOrders: DashboardSummaryMetric;
        totalCustomers: DashboardSummaryMetric;
    };
    salesOverview: { labels: string[]; data: number[] };
    performance: { labels: string[]; datasets: Array<{ label: string; data: number[]; color: string }> };
    interBranchPerformance: { labels: string[]; data: number[] };
    branches: Array<{
        id: number;
        branchName: string;
        location: string;
        employees: number;
        totalSales: number;
    }>;
    branchLegend: Array<{ name: string; color: string }>;
};
