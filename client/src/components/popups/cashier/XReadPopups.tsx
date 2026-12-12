import { useEffect, useState } from "react";
import { useOutletContext, useParams, useSearchParams } from "react-router";

// Components
import { Button } from "../../Button";
import { PopUp } from "../../PopUp";
import { Text } from "../../Text";
import { PrintSequencePopup } from "../PrintSequencePopup";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";
import { useGlobalContext } from "../../../pages/shared/AccessValidator";

// Routes & Utils
import { ROUTES } from "../../../routes/Routes";
import { formatMoney } from "../../../utils/moneyUtils";
import { formatTransactionId } from "../../../utils/formatId";
import {
    filterCashierTransactions,
    formatManilaDate,
    formatManilaTime,
    paymentMethodLabel,
} from "../../../utils/cashierToday";

// API Services
import { getCashierTransaction, getCashierTransactions, type TransactionEntry } from "../../../api/transactionService";
import type { CashierXReadOutletContext } from "../../../pages/cashier/Cashier.XRead";

function useCloseXReadPopup() {
    const navigate = useNavigatePage();
    return () => navigate(ROUTES.CASHIER.xRead);
}

export function XReadViewPopup() {
    const { receiptNo } = useParams();
    const handleClose = useCloseXReadPopup();
    const outletContext = useOutletContext<CashierXReadOutletContext | null>();

    // Reuse the entry the X-Read page already loaded when available;
    // otherwise fetch the single transaction by id.
    const contextTransaction = outletContext?.transactions.find((entry) => String(entry.id) === receiptNo) ?? null;

    const popupKey = receiptNo ?? "";
    const [fetchedTransaction, setFetchedTransaction] = useState<{
        key: string;
        transaction: TransactionEntry | null;
    } | null>(null);
    const [fetchError, setFetchError] = useState<{ key: string; message: string } | null>(null);
    const [settledFetchKey, setSettledFetchKey] = useState<string | null>(null);

    const transaction =
        contextTransaction ?? (fetchedTransaction?.key === popupKey ? fetchedTransaction.transaction : null);
    const error = contextTransaction ? "" : fetchError?.key === popupKey ? fetchError.message : "";
    const isLoading = !contextTransaction && settledFetchKey !== popupKey;

    useEffect(() => {
        if (contextTransaction || !receiptNo) return;

        let active = true;
        getCashierTransaction(receiptNo)
            .then((result) => {
                if (active) setFetchedTransaction({ key: popupKey, transaction: result });
            })
            .catch((loadError) => {
                if (active) {
                    setFetchError({
                        key: popupKey,
                        message: loadError instanceof Error ? loadError.message : "Unable to load transaction.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledFetchKey(popupKey);
            });

        return () => {
            active = false;
        };
    }, [contextTransaction, popupKey, receiptNo]);

    const detailRows: Array<[string, string]> = transaction
        ? [
              ["Date", formatManilaDate(transaction.dateofTransaction)],
              ["Time", formatManilaTime(transaction.dateofTransaction)],
              ["Receipt No.", formatTransactionId(transaction.id)],
              ["Payment Method", paymentMethodLabel(transaction.paymentMethod)],
              ["Amount", `₱ ${formatMoney(transaction.totalPrice)}`],
              ["Status", transaction.status],
          ]
        : [];

    return (
        <PopUp title="X-READ TRANSACTION" handleCloseProp={handleClose} className="!w-[560px]">
            {isLoading ? (
                <section className="flex flex-col items-center gap-4 py-2">
                    <Text size="medium" variant="brown" align="center">
                        Loading transaction...
                    </Text>
                </section>
            ) : error ? (
                <section className="flex flex-col items-center gap-4 py-2">
                    <Text size="medium" variant="crimson" role="alert" align="center">
                        {error}
                    </Text>
                    <Button type="button" onClick={handleClose} size="normal">
                        CLOSE
                    </Button>
                </section>
            ) : transaction ? (
                <section className="flex flex-col gap-4">
                    {detailRows.map(([label, value]) => (
                        <div key={label} className="flex items-start justify-between gap-4 border-b border-cream pb-2">
                            <Text size="description" weight="bold" variant="crimson">
                                {label}
                            </Text>
                            <Text size="description" weight="medium" variant="brown" align="right">
                                {value}
                            </Text>
                        </div>
                    ))}
                    {transaction.transactionItems.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <Text size="description" weight="bold" variant="crimson">
                                Items
                            </Text>
                            {transaction.transactionItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-start justify-between gap-4 border-b border-cream pb-2"
                                >
                                    <Text size="description" weight="medium" variant="brown">
                                        {item.productId !== null
                                            ? `Product #${item.productId}`
                                            : item.branchWideOfferId !== null
                                              ? `Bundle offer #${item.branchWideOfferId}`
                                              : "Item"}
                                    </Text>
                                    <Text size="description" weight="medium" variant="brown" align="right">
                                        {`${item.quantity} × ₱ ${formatMoney(item.currentPrice)} = ₱ ${formatMoney(item.quantity * item.currentPrice)}`}
                                    </Text>
                                </div>
                            ))}
                        </div>
                    )}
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
    const { user } = useGlobalContext();
    const userId = user?.id;
    const outletContext = useOutletContext<CashierXReadOutletContext | null>();

    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    const paymentMethod = searchParams.get("paymentMethod") ?? "all";
    const search = searchParams.get("search") ?? "";

    // Reuse the filtered transactions the X-Read page already loaded when
    // they were filtered for exactly these params; otherwise fetch the
    // transaction list here and filter it the same way.
    const contextTransactions =
        outletContext?.params?.from === from &&
        outletContext.params.to === to &&
        outletContext.params.paymentMethod === paymentMethod &&
        outletContext.params.search === search
            ? outletContext.transactions
            : null;

    const popupKey = `${userId ?? ""}|${from}|${to}|${paymentMethod}|${search}`;
    const [fetchedTransactions, setFetchedTransactions] = useState<{
        key: string;
        transactions: TransactionEntry[];
    } | null>(null);
    const [fetchError, setFetchError] = useState<{ key: string; message: string } | null>(null);
    const [settledFetchKey, setSettledFetchKey] = useState<string | null>(null);

    const transactions =
        contextTransactions ?? (fetchedTransactions?.key === popupKey ? fetchedTransactions.transactions : []);
    const error = contextTransactions ? "" : fetchError?.key === popupKey ? fetchError.message : "";
    const isLoading = !contextTransactions && settledFetchKey !== popupKey;

    useEffect(() => {
        if (contextTransactions) return;

        let active = true;
        getCashierTransactions()
            .then((result) => {
                if (active) {
                    setFetchedTransactions({
                        key: popupKey,
                        transactions: filterCashierTransactions(result.transactions, {
                            userId,
                            from,
                            to,
                            paymentMethod,
                            search,
                        }),
                    });
                }
            })
            .catch((loadError) => {
                if (active) {
                    setFetchError({
                        key: popupKey,
                        message: loadError instanceof Error ? loadError.message : "Unable to load transactions.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledFetchKey(popupKey);
            });

        return () => {
            active = false;
        };
    }, [contextTransactions, popupKey, userId, from, to, paymentMethod, search]);

    const total = transactions.reduce((sum, entry) => sum + entry.totalPrice, 0);
    const formatAmount = (amount: number) => `₱ ${formatMoney(amount)}`;
    const dateRange = from || to ? `${from || "Any date"} to ${to || "Any date"}` : "All dates";
    const reportSubtitle = `${dateRange} · ${paymentMethod === "all" ? "All methods" : paymentMethod}`;

    return (
        <PopUp title="X-READ REPORT" subtitle={reportSubtitle} size="lg" handleCloseProp={handleClose}>
            <div className="flex flex-col gap-4" data-no-drag>
                {isLoading && <Text variant="brown">Loading transactions...</Text>}
                {error && (
                    <Text variant="crimson" role="alert">
                        {error}
                    </Text>
                )}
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
                    {transactions.length
                        ? transactions.map((transaction) => (
                              <div
                                  key={transaction.id}
                                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-cream pb-2"
                              >
                                  <Text
                                      className="min-w-0 [&>p]:wrap-break-word"
                                      size="description"
                                      weight="bold"
                                      variant="crimson"
                                  >
                                      {formatTransactionId(transaction.id)}
                                  </Text>
                                  <Text size="description" weight="bold" variant="brown" align="right">
                                      {formatAmount(transaction.totalPrice)}
                                  </Text>
                                  <Text size="small" weight="medium" variant="brown">
                                      {formatManilaDate(transaction.dateofTransaction)} ·{" "}
                                      {formatManilaTime(transaction.dateofTransaction)} ·{" "}
                                      {paymentMethodLabel(transaction.paymentMethod)}
                                  </Text>
                              </div>
                          ))
                        : !isLoading &&
                          !error && (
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
