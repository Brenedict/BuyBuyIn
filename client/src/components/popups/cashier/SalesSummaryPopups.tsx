import { useSearchParams } from "react-router";

import { PopUp } from "../../PopUp";
import { Button } from "../../Button";
import { Text } from "../../Text";

import useNavigatePage from "../../../hooks/useNavigatePage";

import { ROUTES } from "../../../routes/Routes";
import { formatMoney } from "../../../utils/moneyUtils";
import { formatFullDate } from "../../../utils/dateUtils";

// Mock Data
import {
    SALES_SUMMARY_GROUPS,
    SALES_SUMMARY_PAYMENTS,
    type SalesSummaryGroup,
} from "../../../TESTINGDATA/salesSummaryData";

const SUMMARY_BY_LABELS: Record<string, string> = {
    "closing-shift": "Closing Shift",
    day: "Day",
    cashier: "Cashier",
};

function formatDateParam(value: string | null): string | null {
    if (!value) return null;

    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;

    return formatFullDate(new Date(year, month - 1, day));
}

function formatDateRange(from: string | null, to: string | null): string {
    const start = formatDateParam(from);
    const end = formatDateParam(to);

    if (start && end) return `${start} - ${end}`;
    if (start) return `From ${start}`;
    if (end) return `Until ${end}`;
    return "All Dates";
}

function getTotals(groups: SalesSummaryGroup[]) {
    return groups.reduce(
        (totals, group) => ({
            transactions: totals.transactions + group.transactions,
            totalSales: totals.totalSales + group.totalSales,
            discounts: totals.discounts + group.discounts,
            netSales: totals.netSales + group.netSales,
        }),
        { transactions: 0, totalSales: 0, discounts: 0, netSales: 0 }
    );
}

function DetailLine({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex w-full items-baseline justify-between gap-3">
            <Text size="mediumSmall" font="ligconsolata" weight="bold" variant="maroon">
                {label}
            </Text>
            <Text size="mediumSmall" font="ligconsolata" weight="medium" variant="maroon" align="right">
                {value}
            </Text>
        </div>
    );
}

function SectionTitle({ children }: { children: string }) {
    return (
        <Text size="medium" weight="extraBold" variant="crimson" className="border-b border-maroon/30 pb-1">
            {children}
        </Text>
    );
}

export function SalesSummaryViewPopup() {
    const navigate = useNavigatePage();
    const [searchParams] = useSearchParams();

    const handleClose = () => navigate(ROUTES.CASHIER.transactions, true);

    const summaryBy = searchParams.get("summaryBy") ?? "closing-shift";
    const summaryByLabel = SUMMARY_BY_LABELS[summaryBy] ?? SUMMARY_BY_LABELS["closing-shift"];
    const groups = SALES_SUMMARY_GROUPS[summaryBy] ?? SALES_SUMMARY_GROUPS["closing-shift"];
    const totals = getTotals(groups);

    return (
        <PopUp
            title="SALES SUMMARY"
            subtitle={formatDateRange(searchParams.get("from"), searchParams.get("to"))}
            size="md"
            handleCloseProp={handleClose}
        >
            <div className="flex flex-col gap-5 py-2" data-no-drag>
                {/* Net Sales */}
                <div className="flex flex-col items-center">
                    <Text size="mediumBig" weight="bold" variant="maroon" align="center">
                        NET SALES
                    </Text>
                    <Text size="large" weight="extraBold" variant="maroon" align="center">
                        {`PHP ${formatMoney(totals.netSales)}`}
                    </Text>
                    <Text size="mediumSmall" font="ligconsolata" weight="medium" variant="maroon" align="center">
                        {`[ SUMMARY BY: ${summaryByLabel.toUpperCase()} ]`}
                    </Text>
                </div>

                {/* Totals */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>Totals</SectionTitle>
                    <DetailLine label="TOTAL SALES:" value={`PHP ${formatMoney(totals.totalSales)}`} />
                    <DetailLine label="TRANSACTIONS:" value={totals.transactions.toLocaleString()} />
                    <DetailLine label="DISCOUNTS:" value={`PHP ${formatMoney(totals.discounts)}`} />
                    <DetailLine label="NET SALES:" value={`PHP ${formatMoney(totals.netSales)}`} />
                </div>

                {/* Breakdown based on the selected "Summary By" */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>{`By ${summaryByLabel}`}</SectionTitle>
                    {groups.map((group) => (
                        <DetailLine
                            key={group.label}
                            label={`${group.label} (${group.transactions})`}
                            value={`PHP ${formatMoney(group.netSales)}`}
                        />
                    ))}
                </div>

                {/* Payment Methods */}
                <div className="flex flex-col gap-1">
                    <SectionTitle>Payment Methods</SectionTitle>
                    {SALES_SUMMARY_PAYMENTS.map((payment) => (
                        <DetailLine
                            key={payment.method}
                            label={`${payment.method.toUpperCase()}:`}
                            value={`PHP ${formatMoney(payment.amount)}`}
                        />
                    ))}
                </div>
            </div>

            <div className="flex w-full gap-2 pt-4">
                <Button type="button" variant="secondary" size="normal" className="flex-1" onClick={handleClose}>
                    CLOSE
                </Button>
            </div>
        </PopUp>
    );
}
