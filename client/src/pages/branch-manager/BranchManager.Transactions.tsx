// General Imports
import { useState } from "react";
import { Outlet, useLoaderData } from "react-router";

// Components
import { PageHeader } from "../../components/PageHeader";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import Icon from "../../components/Icon";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { useTimeframeFilter } from "../../hooks/useTimeframeFilter";

// BuyBuyIn Shared Imports
import type { PaymentMethodType } from "@buybuyin/shared/prisma/enums";

// API Services
import type { TransactionListResponse } from "../../api/transactionService";

// Material UI Icons
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutward";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

// Routes & Utils
import { ROUTES } from "../../routes/Routes";
import { formatShortDate, type TransactionTimeframe } from "../../utils/dateUtils";
import { formatTransactionId, formatUserId } from "../../utils/formatId";

export function NumberFormat(value: number, symbol?: string) {
    return `${symbol ?? ""}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// TYPES
type TransactionRow = {
    id: number;
    userId: number | null;
    cashier: string;
    quantity: number;
    price: number;
    dateofTransaction: string;
    date: string;
    paymentMethod: string;
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
    CASH: "Cash",
    ECASH: "GCash Digital",
    CARD: "Card Payment",
};

const formatTransactionDate = (date: string) => {
    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime()) ? date : formatShortDate(parsed);
};

// SUB COMPONENTS
interface StatCardsProps {
    transactions: TransactionRow[];
}

function StatCardsSection({ transactions }: StatCardsProps) {
    const revenue = transactions.reduce((sum, txn) => sum + txn.price, 0);
    const totalOrders = transactions.length;
    const avgOrderValue = totalOrders > 0 ? revenue / totalOrders : 0;
    const totalCustomers = new Set(transactions.map((txn) => txn.userId).filter((id) => id !== null)).size;

    const StatCard = ({
        title,
        value,
        isCurrency = false,
        icon,
    }: {
        title: string;
        value: number;
        isCurrency?: boolean;
        icon: any;
    }) => (
        <Card isGlass={false} className="min-w-0">
            <Card.Body className="flex items-center justify-between py-4">
                <div className="flex w-full flex-col gap-2">
                    <div className="flex w-full items-center justify-between gap-3">
                        <Text size="description" variant="slate-medium" weight="bold" className="uppercase">
                            {title}
                        </Text>
                        <Icon
                            icon={icon}
                            size="medium"
                            variant="crimson"
                            bg={{ variant: "off-white", type: "circle", padding: "small" }}
                        />
                    </div>
                    <Text size="bigger" variant="crimson" weight="extraBold">
                        {isCurrency ? `₱${value.toLocaleString()}` : value.toLocaleString()}
                    </Text>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center text-[#4CAF50]">
                            <Icon
                                icon={ArrowOutwardIcon}
                                size="small"
                                variant="off-white"
                                className="!text-[#4CAF50]"
                            />
                            <Text size="smaller" weight="bold" className="!text-[#4CAF50]">
                                12.3%
                            </Text>
                        </div>
                        <Text size="smaller" variant="slate-medium">
                            From last day
                        </Text>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Revenue" value={revenue} isCurrency icon={PaymentsOutlinedIcon} />
            <StatCard title="Average Order Value" value={avgOrderValue} isCurrency icon={PointOfSaleOutlinedIcon} />
            <StatCard title="Total Orders" value={totalOrders} icon={ShoppingCartOutlinedIcon} />
            <StatCard title="Total Customers" value={totalCustomers} icon={GroupOutlinedIcon} />
        </div>
    );
}

// Controls
interface ControlsProps {
    searchQuery: string;
    setSearchQuery: (val: string) => void;
    timeframe: TransactionTimeframe;
    setTimeframe: (val: TransactionTimeframe) => void;
    paymentFilter: string;
    setPaymentFilter: (val: string) => void;
    quantityFilter: string;
    setQuantityFilter: (val: string) => void;
}

function ControlsSection({
    searchQuery,
    setSearchQuery,
    timeframe,
    setTimeframe,
    paymentFilter,
    setPaymentFilter,
    quantityFilter,
    setQuantityFilter,
}: ControlsProps) {
    return (
        <Card isGlass={false} className="overflow-visible! z-20 relative">
            <Card.Body className="flex flex-wrap items-center justify-between gap-6 overflow-visible!">
                <div className="flex-1 min-w-[300px]">
                    <SearchInput
                        placeholder="Search transaction, cashier ID"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full!"
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-4">
                    <div className="w-48">
                        <SelectInput
                            name="paymentFilter"
                            defaultValue={paymentFilter}
                            className="py-1!"
                            onChange={(e) => setPaymentFilter(e.target.value)}
                            options={{
                                "All Methods": "All Methods",
                                Cash: "Cash",
                                "GCash Digital": "GCash Digital",
                                "Card Payment": "Card Payment",
                                "Maya QR": "Maya QR",
                            }}
                        />
                    </div>

                    <div className="w-48">
                        <SelectInput
                            name="quantityFilter"
                            defaultValue={quantityFilter}
                            className="py-1!"
                            onChange={(e) => setQuantityFilter(e.target.value)}
                            options={{
                                "All Quantities": "All Quantities",
                                "1 - 5 items": "1 - 5 items",
                                "6 - 10 items": "6 - 10 items",
                                "11+ items": "11+ items",
                            }}
                        />
                    </div>

                    <div className="w-32">
                        <SelectInput
                            key={timeframe}
                            name="timeframeFilter"
                            defaultValue={timeframe}
                            className="py-1!"
                            variant="button"
                            onChange={(e) => setTimeframe(e.target.value as TransactionTimeframe)}
                            options={{
                                Today: "today",
                                "Last 7 Days": "last7days",
                                "Last 30 Days": "last30days",
                                "All Time": "all",
                            }}
                        />
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
}

// Transaction List
interface TransactionListProps {
    transactions: TransactionRow[];
    onView: (id: number) => void;
}

function TransactionListSection({ transactions, onView }: TransactionListProps) {
    return (
        <Card isGlass={false}>
            <Card.Body>
                <Text weight="bold" size="big" variant="crimson">
                    Transaction History
                </Text>
            </Card.Body>

            <Card.Body removePadding bordered={false}>
                <Table
                    pagination={{
                        maxItems: 5,
                        bgVariant: "cream-muted",
                        borderVariant: "brown",
                        borderedTop: true,
                        textSize: "description",
                        textVariant: "crimson",
                        textWeight: "medium",
                    }}
                    rounded={false}
                    bordered={false}
                >
                    <Table.Row borderedBottom>
                        <Table.Header text="Transaction ID" />
                        <Table.Header text="Cashier Name" />
                        <Table.Header text="Quantity" />
                        <Table.Header text="Price" />
                        <Table.Header text="Date" />
                        <Table.Header text="Payment Method" />
                        <Table.Header text="Action" />
                    </Table.Row>

                    {transactions.map((txn) => (
                        <Table.Row key={txn.id} borderedBottom>
                            <Table.Data>
                                <div className="mx-auto w-[160px] break-all text-center font-medium leading-tight text-brown">
                                    {formatTransactionId(txn.id)}
                                </div>
                            </Table.Data>
                            <Table.Data>
                                <div className="mx-auto w-[160px] break-all text-center font-medium leading-tight text-brown">
                                    {txn.cashier}
                                </div>
                            </Table.Data>
                            <Table.Data text={txn.quantity.toString()} />
                            <Table.Data text={NumberFormat(txn.price, "₱")} />
                            <Table.Data text={txn.date} />
                            <Table.Data text={txn.paymentMethod} />
                            <Table.Data>
                                <div className="flex justify-center gap-2">
                                    <Button
                                        variant="secondary"
                                        size="small"
                                        className="min-w-[5.25rem] shadow-sm"
                                        onClick={() => onView(txn.id)}
                                        leftIcon={VisibilityOutlinedIcon}
                                    >
                                        View
                                    </Button>
                                </div>
                            </Table.Data>
                        </Table.Row>
                    ))}
                </Table>
            </Card.Body>
        </Card>
    );
}

// MAIN COMPONENT
export default function BranchManager_Transactions() {
    const { transactions } = useLoaderData<TransactionListResponse>();
    const navigate = useNavigatePage();
    const { timeframe, setTimeframe, matchesTimeframe } = useTimeframeFilter();
    const [searchQuery, setSearchQuery] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("All Methods");
    const [quantityFilter, setQuantityFilter] = useState("All Quantities");
    const rows: TransactionRow[] = transactions.map((txn) => ({
        id: txn.id,
        userId: txn.user?.id ?? null,
        cashier: txn.user ? `${txn.user.firstName} ${txn.user.lastName}`.trim() || formatUserId(txn.user.id) : "-",
        quantity: txn.transactionItems.length,
        price: txn.totalPrice,
        dateofTransaction: txn.dateofTransaction,
        date: formatTransactionDate(txn.dateofTransaction),
        paymentMethod: PAYMENT_METHOD_LABELS[txn.paymentMethod] ?? txn.paymentMethod,
    }));

    // filtering logic
    const filteredTransactions = rows.filter((txn) => {
        const searchLower = searchQuery.toLowerCase();

        const matchesSearch =
            txn.id.toString().toLowerCase().includes(searchLower) || txn.cashier.toLowerCase().includes(searchLower);

        const matchesPayment = paymentFilter === "All Methods" ? true : txn.paymentMethod === paymentFilter;

        let matchesQuantity = true;
        if (quantityFilter === "1 - 5 items") {
            matchesQuantity = txn.quantity >= 1 && txn.quantity <= 5;
        } else if (quantityFilter === "6 - 10 items") {
            matchesQuantity = txn.quantity >= 6 && txn.quantity <= 10;
        } else if (quantityFilter === "11+ items") {
            matchesQuantity = txn.quantity >= 11;
        }

        return matchesSearch && matchesPayment && matchesQuantity && matchesTimeframe(txn.dateofTransaction);
    });

    const handleView = (id: number) => navigate(ROUTES.BRANCH_MANAGER.transactionsView(String(id)), true);

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-6 py-6 px-10">
                <PageHeader
                    headerText="Transactions"
                    descriptionText="Monitor and review all recent branch transactions."
                />

                <StatCardsSection transactions={filteredTransactions} />

                <ControlsSection
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    timeframe={timeframe}
                    setTimeframe={setTimeframe}
                    paymentFilter={paymentFilter}
                    setPaymentFilter={setPaymentFilter}
                    quantityFilter={quantityFilter}
                    setQuantityFilter={setQuantityFilter}
                />

                <TransactionListSection transactions={filteredTransactions} onView={handleView} />
            </Card.Body>

            <Outlet />
        </Card>
    );
}
