import { useParams, useSearchParams } from "react-router";

// Components
import { Button } from "../../Button";
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { PrintSequencePopup } from "../PrintSequencePopup";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../../routes/Routes";

// Mock data
import { TABLE_XREAD } from "../../../TESTINGDATA/xreadData";

function useCloseXReadPopup() {
    const navigate = useNavigatePage();
    return () => navigate(ROUTES.CASHIER.xRead);
}

export function XReadViewPopup() {
    const { receiptNo } = useParams();
    const handleClose = useCloseXReadPopup();
    const transaction = TABLE_XREAD.find((entry) => entry.receiptNo === receiptNo);

    return (
        <PopUp title="X-READ TRANSACTION" handleCloseProp={handleClose} className="!w-[560px]">
            {transaction ? (
                <section className="flex flex-col gap-4">
                    {[
                        ["Date", transaction.date],
                        ["Time", transaction.time],
                        ["Receipt No.", transaction.receiptNo],
                        ["Reference No.", transaction.refNo],
                        ["Payment Method", transaction.paymentMethod],
                        [
                            "Amount",
                            `₱ ${transaction.amount.toLocaleString("en-PH", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}`,
                        ],
                    ].map(([label, value]) => (
                        <div key={label} className="flex items-start justify-between gap-4 border-b border-cream pb-2">
                            <Text size="description" weight="bold" variant="crimson">
                                {label}
                            </Text>
                            <Text size="description" weight="medium" variant="brown" align="right">
                                {value}
                            </Text>
                        </div>
                    ))}
                    <Button type="button" onClick={handleClose} className="self-end" size="normal">
                        CLOSE
                    </Button>
                </section>
            ) : (
                <section className="flex flex-col items-center gap-4 py-2">
                    <Text size="medium" weight="bold" variant="crimson" align="center">
                        X-Read transaction not found.
                    </Text>
                    <Button type="button" onClick={handleClose} size="normal">
                        CLOSE
                    </Button>
                </section>
            )}
        </PopUp>
    );
}

export function XReadReportPopup() {
    const [searchParams] = useSearchParams();
    const handleClose = useCloseXReadPopup();
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    const paymentMethod = searchParams.get("paymentMethod") ?? "all";
    const transactions = TABLE_XREAD.filter((entry) => {
        const date = new Date(entry.date);
        if (Number.isNaN(date.getTime())) return false;

        const dateValue = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        return (
            (!from || dateValue >= from) &&
            (!to || dateValue <= to) &&
            (paymentMethod === "all" || entry.paymentMethod === paymentMethod)
        );
    });
    const total = transactions.reduce((sum, entry) => sum + entry.amount, 0);
    const formatAmount = (amount: number) =>
        new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(amount);
    const dateRange = from || to ? `${from || "Any date"} to ${to || "Any date"}` : "All dates";
    const reportSubtitle = `${dateRange} · ${paymentMethod === "all" ? "All methods" : paymentMethod}`;

    return (
        <PopUp title="X-READ REPORT" subtitle={reportSubtitle} size="lg" handleCloseProp={handleClose}>
            <div className="flex flex-col gap-4" data-no-drag>
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-cream p-3">
                    <div className="flex flex-col gap-1">
                        <Text size="small" weight="medium" variant="brown">
                            TRANSACTIONS
                        </Text>
                        <Text size="mediumBig" weight="extraBold" variant="crimson">
                            {transactions.length}
                        </Text>
                    </div>
                    <div className="flex flex-col gap-1">
                        <Text size="small" weight="medium" variant="brown">
                            TOTAL SALES
                        </Text>
                        <Text size="mediumBig" weight="extraBold" variant="crimson">
                            {formatAmount(total)}
                        </Text>
                    </div>
                </div>

                <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
                    {transactions.length ? (
                        transactions.map((transaction) => (
                            <div
                                key={transaction.receiptNo}
                                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-cream pb-2"
                            >
                                <Text
                                    className="min-w-0 [&>p]:wrap-break-word"
                                    size="description"
                                    weight="bold"
                                    variant="crimson"
                                >
                                    {transaction.receiptNo}
                                </Text>
                                <Text size="description" weight="bold" variant="brown" align="right">
                                    {formatAmount(transaction.amount)}
                                </Text>
                                <Text size="small" weight="medium" variant="brown">
                                    {transaction.date} · {transaction.time} · {transaction.paymentMethod}
                                </Text>
                            </div>
                        ))
                    ) : (
                        <Text size="description" variant="brown" align="center">
                            No X-read transactions found for this date range.
                        </Text>
                    )}
                </div>

                <Button type="button" variant="secondary" size="normal" className="self-end" onClick={handleClose}>
                    CLOSE
                </Button>
            </div>
        </PopUp>
    );
}

export function XReadPrintPopup() {
    const [searchParams] = useSearchParams();
    const handleClose = useCloseXReadPopup();
    const paymentMethod = searchParams.get("paymentMethod") ?? "all";
    const methodLabel = paymentMethod === "all" ? "ALL METHODS" : paymentMethod.toUpperCase();

    return (
        <PrintSequencePopup
            confirmationTitle={`PRINT ${methodLabel} X-READ REPORT?`}
            printedTitle={`${methodLabel} X-READ REPORT PRINTED`}
            onCancel={handleClose}
            onDone={handleClose}
        />
    );
}
