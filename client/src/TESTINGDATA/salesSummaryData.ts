export type SalesSummaryGroup = {
    label: string;
    transactions: number;
    totalSales: number;
    discounts: number;
    netSales: number;
};

export type SalesSummaryPayment = {
    method: string;
    amount: number;
};

export const SALES_SUMMARY_GROUPS: Record<string, SalesSummaryGroup[]> = {
    "closing-shift": [
        { label: "Morning Shift", transactions: 92, totalSales: 46210.5, discounts: 1520.0, netSales: 44690.5 },
        { label: "Afternoon Shift", transactions: 101, totalSales: 51375.25, discounts: 1830.2, netSales: 49545.05 },
        { label: "Evening Shift", transactions: 55, totalSales: 27844.25, discounts: 900.0, netSales: 26944.25 },
    ],
    day: [
        { label: "May 01, 2025", transactions: 45, totalSales: 18250.2, discounts: 650.0, netSales: 17600.2 },
        { label: "May 02, 2025", transactions: 67, totalSales: 21300.43, discounts: 788.0, netSales: 20512.43 },
        { label: "May 03, 2025", transactions: 87, totalSales: 43608.83, discounts: 1862.2, netSales: 41746.63 },
        { label: "May 04, 2025", transactions: 49, totalSales: 42270.54, discounts: 950.0, netSales: 41320.54 },
    ],
    cashier: [
        { label: "Cashier 1", transactions: 131, totalSales: 66480.3, discounts: 2310.2, netSales: 64170.1 },
        { label: "Cashier 2", transactions: 117, totalSales: 58949.7, discounts: 1940.0, netSales: 57009.7 },
    ],
};

export const SALES_SUMMARY_PAYMENTS: SalesSummaryPayment[] = [
    { method: "Cash", amount: 68520.0 },
    { method: "Card", amount: 31410.5 },
    { method: "E-Cash", amount: 21249.3 },
];
