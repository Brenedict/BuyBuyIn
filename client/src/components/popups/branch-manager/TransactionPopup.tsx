// General Imports
import { useState } from "react";
import { useParams } from "react-router";

// Components
import { Button } from "../../Button";
import { PopUp } from "../../PopUp";
import { PrintSequencePopup } from "../PrintSequencePopup";
import { Text } from "../../Text";

// Temporary mock data (replace once the backend is connected)
import { TABLE_TRANSACTIONS } from "../../../TESTINGDATA/branchData";
import { MOCK_TRANSACTION_PRODUCTS, SAMPLE_TRANSACTIONS } from "../../../TESTINGDATA/manageTransactionsData";

// Routes & Utils
import useNavigatePage from "../../../hooks/useNavigatePage";

type TransactionSummary = {
    id: string;
    cashierId: string;
    quantity: number;
    price: number;
    date: Date | string;
    paymentMethod: string;
};

function getTransaction(id: string | undefined): TransactionSummary | undefined {
    if (!id) return undefined;

    return (
        SAMPLE_TRANSACTIONS.find((transaction) => transaction.id === id) ??
        TABLE_TRANSACTIONS.find((transaction) => transaction.id === id)
    );
}

function formatPrice(price: number) {
    return `₱${price.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatTransactionDate(date: Date | string) {
    return new Date(date).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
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
    const { transactionId } = useParams();
    const navigate = useNavigatePage();
    const transaction = getTransaction(transactionId);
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

    const unitPrice = transaction.quantity > 0 ? transaction.price / transaction.quantity : transaction.price;
    const productCount = Math.min(MOCK_TRANSACTION_PRODUCTS.length, Math.max(0, transaction.quantity));
    const baseProductQuantity = productCount > 0 ? Math.floor(transaction.quantity / productCount) : 0;
    const extraProductQuantity = productCount > 0 ? transaction.quantity % productCount : 0;
    const products = MOCK_TRANSACTION_PRODUCTS.slice(0, productCount).map((name, index) => ({
        name,
        quantity: baseProductQuantity + (index < extraProductQuantity ? 1 : 0),
    }));

    return (
        <PopUp
            title={`ID: ${transaction.id}`}
            subtitle="Transaction Details"
            size="lg"
            className="overflow-hidden"
            handleCloseProp={handleClose}
        >
            <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <DetailField label="Cashier ID" value={transaction.cashierId} />
                    <DetailField label="Date" value={formatTransactionDate(transaction.date)} />
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                        <Text size="normal" weight="medium" variant="crimson">
                            Product/s
                        </Text>
                        <div className="divide-y divide-slate-light overflow-hidden rounded-lg border border-slate-light">
                            {products.map((product) => (
                                <div key={product.name} className="flex min-h-12 items-center px-4 py-2">
                                    <Text size="normal" weight="medium" variant="slate-medium">
                                        {product.quantity}x {product.name}
                                    </Text>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <Text size="normal" weight="medium" variant="crimson">
                            Price per unit
                        </Text>
                        <div className="divide-y divide-slate-light overflow-hidden rounded-lg border border-slate-light">
                            {products.map((product) => (
                                <div key={product.name} className="flex min-h-12 items-center px-4 py-2">
                                    <Text size="normal" weight="medium" variant="slate-medium">
                                        {formatPrice(unitPrice)}
                                    </Text>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <Text size="normal" weight="medium" variant="crimson">
                            Total
                        </Text>
                        <Text size="normal" weight="medium" variant="slate-medium">
                            {formatPrice(transaction.price)}
                        </Text>
                        <Text size="description" weight="regular" variant="slate-medium">
                            Prices may vary overtime.
                        </Text>
                    </div>
                    <div className="flex flex-col gap-4">
                        <DetailField label="Quantity" value={String(transaction.quantity)} />
                        <DetailField label="Payment Method" value={transaction.paymentMethod} />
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
