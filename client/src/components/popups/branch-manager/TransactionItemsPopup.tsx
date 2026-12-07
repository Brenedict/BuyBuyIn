// General Imports
import { useLoaderData } from "react-router";

// Components
import { PopUp } from "../../PopUp";
import { Card } from "../../Card";
import { Text } from "../../Text";
import Table from "../../Table";

// Hooks
import useNavigatePage from "../../../hooks/useNavigatePage";

// BuyBuyIn Shared Imports
import type { PaymentMethodType } from "@buybuyin/shared/prisma/enums";

// API Services
import type { TransactionEntry, TransactionItemEntry } from "../../../api/transactionService";

// Pages (shared formatting)
import { NumberFormat } from "../../../pages/branch-manager/BranchManager.Transactions";

// Routes & Utils
import { ROUTES } from "../../../routes/Routes";
import { formatShortDate } from "../../../utils/dateUtils";

const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
    CASH: "Cash",
    ECASH: "GCash Digital",
    CARD: "Card Payment",
};

const formatDate = (date: string) => {
    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime()) ? date : formatShortDate(parsed);
};

const describeItem = (item: TransactionItemEntry) => {
    const label =
        item.branchWideOfferId !== null
            ? `Branch-wide offer #${item.branchWideOfferId} (discount)`
            : `Product #${item.productId}`;

    return item.isBundle ? `${label} · Bundle` : label;
};

function SummaryRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-4">
            <Text size="normal" variant="slate-medium">
                {label}
            </Text>
            <Text size="normal" variant="brown" weight="bold">
                {value}
            </Text>
        </div>
    );
}

export function TransactionItemsView({ transaction }: { transaction: TransactionEntry }) {
    return (
        <div data-no-drag className="flex flex-col gap-4">
            <Card isGlass={false} dropShadow={false}>
                <Card.Body className="flex flex-col gap-2">
                    <SummaryRow label="Transaction ID" value={`#${transaction.id}`} />
                    <SummaryRow label="Date" value={formatDate(transaction.dateofTransaction)} />
                    <SummaryRow
                        label="Payment method"
                        value={PAYMENT_METHOD_LABELS[transaction.paymentMethod] ?? transaction.paymentMethod}
                    />
                    <SummaryRow label="Discount" value={NumberFormat(transaction.discount, "₱")} />
                    <SummaryRow label="Total" value={NumberFormat(transaction.totalPrice, "₱")} />
                </Card.Body>
            </Card>

            <Table rounded={true} shadow={false}>
                <Table.Row borderedBottom>
                    <Table.Header text="Item" bgVariant="crimson" isPadded={false} />
                    <Table.Header text="Quantity" bgVariant="crimson" isPadded={false} />
                    <Table.Header text="Unit Price / Discount" bgVariant="crimson" isPadded={false} />
                    <Table.Header text="Amount" bgVariant="crimson" isPadded={false} />
                </Table.Row>
                {transaction.transactionItems.map((item) => {
                    const isOffer = item.branchWideOfferId !== null;

                    return (
                        <Table.Row key={item.id} borderedBottom>
                            <Table.Data text={describeItem(item)} className="whitespace-nowrap" />
                            <Table.Data text={isOffer ? "-" : item.quantity.toString()} />
                            <Table.Data
                                text={
                                    isOffer
                                        ? `-${NumberFormat(item.currentPrice, "₱")}`
                                        : NumberFormat(item.currentPrice, "₱")
                                }
                            />
                            <Table.Data
                                text={isOffer ? "-" : NumberFormat(item.quantity * item.currentPrice, "₱")}
                                weight="bold"
                            />
                        </Table.Row>
                    );
                })}
            </Table>
        </div>
    );
}

// Popup wrapper: loads the transaction for the URL and closes back to the transactions page
export function ViewTransactionPopup() {
    const navigate = useNavigatePage();
    const transaction = useLoaderData<TransactionEntry | null>();

    const handleClose = () => navigate(ROUTES.BRANCH_MANAGER.transactions, true);

    return (
        <PopUp title="View Transaction" size="lg" handleCloseProp={handleClose}>
            {transaction ? (
                <TransactionItemsView transaction={transaction} />
            ) : (
                <Text variant="brown">Transaction not found.</Text>
            )}
        </PopUp>
    );
}
