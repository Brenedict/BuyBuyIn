import bill20 from "../assets/cash/bill-20.png";
import bill50 from "../assets/cash/bill-50.png";
import bill100 from "../assets/cash/bill-100.png";
import bill200 from "../assets/cash/bill-200.png";
import bill500 from "../assets/cash/bill-500.png";
import bill1000 from "../assets/cash/bill-1000.png";
import coin25c from "../assets/cash/coin-25c.png";
import coin1 from "../assets/cash/coin-1.png";
import coin5 from "../assets/cash/coin-5.png";
import coin10 from "../assets/cash/coin-10.png";

export interface CashDenomination {
    id: string;
    label: string;
    value: number;
    imageSrc: string;
}

export interface ShiftSummary {
    netAmount: number;
    othersPayment: number;
    totalRefund: number;
    totalReturn: number;
    totalVoid: number;
    chargeAmount: number;
    regDiscAmount: number;
    totalCashIn: number;
    pointsRedeem: number;
    cashSales: number;
    openingRefund: number;
    totalCashOut: number;
    totalCash: number;
}

export const TABLE_CASH_DENOMINATIONS: CashDenomination[] = [
    { id: "bill-1000", label: "PHP 1,000", value: 1000, imageSrc: bill1000 },
    { id: "bill-500", label: "PHP 500", value: 500, imageSrc: bill500 },
    { id: "bill-200", label: "PHP 200", value: 200, imageSrc: bill200 },
    { id: "bill-100", label: "PHP 100", value: 100, imageSrc: bill100 },
    { id: "bill-50", label: "PHP 50", value: 50, imageSrc: bill50 },
    { id: "bill-20", label: "PHP 20", value: 20, imageSrc: bill20 },
    { id: "coin-10", label: "PHP 10", value: 10, imageSrc: coin10 },
    { id: "coin-5", label: "PHP 5", value: 5, imageSrc: coin5 },
    { id: "coin-1", label: "PHP 1", value: 1, imageSrc: coin1 },
    { id: "coin-25c", label: "PHP 0.25", value: 0.25, imageSrc: coin25c },
];

// Temporary UI values until cashier shift summary endpoints are available.
export const MOCK_SHIFT_SUMMARY: ShiftSummary = {
    netAmount: 4280,
    othersPayment: 0,
    totalRefund: 0,
    totalReturn: 0,
    totalVoid: 0,
    chargeAmount: 0,
    regDiscAmount: 0,
    totalCashIn: 4280,
    pointsRedeem: 0,
    cashSales: 4280,
    openingRefund: 0,
    totalCashOut: 0,
    totalCash: 4280,
};