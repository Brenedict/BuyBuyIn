// General Imports
import { useState } from "react";
import { useLoaderData } from "react-router";

// BuyBuyIn Shared Imports
import type { PaymentMethodType } from "@buybuyin/shared/prisma/enums";

// Components
import { Button } from "../../Button";
import { PopUp } from "../../PopUp";
import { PrintSequencePopup } from "../PrintSequencePopup";
import { Text } from "../../Text";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// API Services
import type { TransactionEntry, TransactionItemEntry } from "../../../api/transactionService";
import { formatTransactionId } from "../../../utils/formatId";

const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
    CASH: "Cash",
    ECASH: "GCash Digital",
    CARD: "Card Payment",
};
function formatPrice(price: number) {
    return `₱${price.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatTransactionDate(date: string) {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return date;
    }

    return parsed.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
}

function getCashierName(transaction: TransactionEntry) {
    const firstName = transaction.user?.firstName?.trim() ?? "";
    const lastName = transaction.user?.lastName?.trim() ?? "";
    const fullName = `${firstName} ${lastName}`.trim();

    return fullName || "Unknown Cashier";
}

function getItemLabel(item: TransactionItemEntry) {
    if (item.branchWideOfferId !== null) {
        return `Branch-wide offer #${item.branchWideOfferId} (discount)`;
    }

    if (item.productId !== null) {
        return `Product #${item.productId}`;
    }

    return "Unknown item";
}
function DetailField({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col gap-2">
            <Text size="normal" weight="medium" variant="crimson">
                {label}
            </Text>
            <div className="flex min-h-12 items-center rounded-lg border border-slate-light px-4 py-2">
                <Text size="normal" weight="medium" variant="slate-medium" className="min-w-0 break-all">
                    {value}
                </Text>
            </div>
        </div>
    );
}

export function BranchManagerTransactionPopup({ returnTo }: { returnTo: string }) {
    const navigate = useNavigatePage();
    const transaction = useLoaderData<TransactionEntry | null>();
    const [showPrintSequence, setShowPrintSequence] = useState(false);

    const handleClose = () => navigate(returnTo, true);

    if (!transaction) {
        return (
            <PopUp title="Transaction Not Found" size="sm" handleCloseProp={handleClose}>
                <div className="flex flex-col gap-4">
                    <Text>The transaction you are looking for could not be found.</Text>
                    <Button type="button" variant="secondary" onClick={handleClose}>
                        Close
                    </Button>
                </div>
            </PopUp>
        );
    }

    if (showPrintSequence) {
        return (
            <PrintSequencePopup
                confirmationTitle="PRINT TRANSACTION?"
                printedTitle="TRANSACTION PRINTED"
                onCancel={() => setShowPrintSequence(false)}
                onDone={handleClose}
            />
        );
    }

    const itemRows = transaction.transactionItems;
    const quantityTotal = itemRows.reduce((sum, item) => sum + item.quantity, 0);
    const paymentMethod = PAYMENT_METHOD_LABELS[transaction.paymentMethod] ?? transaction.paymentMethod;

    return (
        <PopUp
            title={`ID: ${formatTransactionId(transaction.id)}`}
            subtitle="Transaction Details"
            size="lg"
            className="overflow-hidden"
            handleCloseProp={handleClose}
        >
            <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <DetailField label="Cashier" value={getCashierName(transaction)} />
                    <DetailField label="Date" value={formatTransactionDate(transaction.dateofTransaction)} />
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                        <Text size="normal" weight="medium" variant="crimson">
                            Product/s
                        </Text>
                        <div className="divide-y divide-slate-light overflow-hidden rounded-lg border border-slate-light">
                            {itemRows.length === 0 ? (
                                <div className="flex min-h-12 items-center px-4 py-2">
                                    <Text size="normal" weight="medium" variant="slate-medium">
                                        No items
                                    </Text>
                                </div>
                            ) : (
                                itemRows.map((item) => (
                                    <div key={item.id} className="flex min-h-12 items-center px-4 py-2">
                                        <Text size="normal" weight="medium" variant="slate-medium">
                                            {item.quantity}x {getItemLabel(item)}
                                            {item.isBundle ? " (Bundle)" : ""}
                                        </Text>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <Text size="normal" weight="medium" variant="crimson">
                            Price / Discount
                        </Text>
                        <div className="divide-y divide-slate-light overflow-hidden rounded-lg border border-slate-light">
                            {itemRows.length === 0 ? (
                                <div className="flex min-h-12 items-center px-4 py-2">
                                    <Text size="normal" weight="medium" variant="slate-medium">
                                        -
                                    </Text>
                                </div>
                            ) : (
                                itemRows.map((item) => {
                                    const isOffer = item.branchWideOfferId !== null;

                                    return (
                                        <div key={item.id} className="flex min-h-12 items-center px-4 py-2">
                                            <Text size="normal" weight="medium" variant="slate-medium">
                                                {isOffer ? `-${formatPrice(item.currentPrice)}` : formatPrice(item.currentPrice)}
                                            </Text>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <Text size="normal" weight="medium" variant="crimson">
                            Total
                        </Text>
                        <Text size="normal" weight="medium" variant="slate-medium">
                            {formatPrice(transaction.totalPrice)}
                        </Text>
                        <Text size="description" weight="regular" variant="slate-medium">
                            Discount: {formatPrice(transaction.discount)}
                        </Text>
                        <Text size="description" weight="regular" variant="slate-medium">
                            Prices may vary overtime.
                        </Text>
                    </div>
                    <div className="flex flex-col gap-4">
                        <DetailField label="Quantity" value={String(quantityTotal)} />
                        <DetailField label="Payment Method" value={paymentMethod} />
                    </div>
                </div>

                <div className="-mx-5 -mb-3 flex justify-end bg-crimson px-5 py-4 lg:-mx-6 lg:-mb-4 lg:px-6">
                    <Button
                        type="button"
                        variant="popup"
                        className="font-sans-flex"
                        onClick={() => setShowPrintSequence(true)}
                    >
                        Print Transaction
                    </Button>
                </div>
            </div>
        </PopUp>
    );
}
