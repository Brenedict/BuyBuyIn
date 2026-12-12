import { useEffect, useState } from "react";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import GeneralInput from "../../components/inputs/GeneralInput";
import { Outlet } from "react-router";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import Table from "../../components/Table";
import { PageHeader } from "../../components/PageHeader";

// API Services
import { getCashierTransactions, type TransactionEntry } from "../../api/transactionService";

// Hooks & Utils
import { useGlobalContext } from "../shared/AccessValidator";
import {
    filterCashierTransactions,
    formatManilaDate,
    formatManilaTime,
    manilaTodayString,
    paymentMethodLabel,
} from "../../utils/cashierToday";
import { formatMoney } from "../../utils/moneyUtils";
import { formatTransactionId } from "../../utils/formatId";

// Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

const PAYMENT_METHODS = {
    "All Methods": "all",
    Cash: "Cash",
    Card: "Card",
    "E-Cash": "E-Cash",
};

export type CashierXReadParams = {
    from: string;
    to: string;
    paymentMethod: string;
    search: string;
};

// Passed to the nested popups via <Outlet> so they can reuse the filtered
// transactions this page already fetched. `params` records the filters the
// transactions were actually loaded/filtered for, so a popup only reuses
// them when its own params match.
export type CashierXReadOutletContext = {
    transactions: TransactionEntry[];
    params: CashierXReadParams | null;
};

function Date_Section({
    from,
    to,
    search,
    paymentMethod,
    onFromChange,
    onToChange,
    onSearchChange,
    onPaymentMethodChange,
    onView,
    onPrint,
}: {
    from: string;
    to: string;
    search: string;
    paymentMethod: string;
    onFromChange: (value: string) => void;
    onToChange: (value: string) => void;
    onSearchChange: (value: string) => void;
    onPaymentMethodChange: (value: string) => void;
    onView: () => void;
    onPrint: () => void;
}) {
    const gap = "gap-[0.8rem]";
    return (
        <Card isGlass={false}>
            <Card.Body className="flex flex-col justify-center gap-[2rem]">
                <div className={`flex w-full flex-col justify-center ${gap}`}>
                    <div className={`flex w-full flex-wrap items-end justify-center ${gap}`}>
                        <div className={`flex min-w-48 flex-1 flex-col ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                From
                            </Text>
                            <GeneralInput
                                id="xread-from"
                                aria-label="From date"
                                type="date"
                                value={from}
                                onChange={(event) => onFromChange(event.target.value)}
                            />
                        </div>
                        <div className={`flex min-w-48 flex-1 flex-col ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                To
                            </Text>
                            <GeneralInput
                                id="xread-to"
                                aria-label="To date"
                                type="date"
                                value={to}
                                onChange={(event) => onToChange(event.target.value)}
                            />
                        </div>
                        <Button variant="secondary" size="medium" leftIcon={VisibilityOutlinedIcon} onClick={onView}>
                            VIEW
                        </Button>
                    </div>
                </div>
                <div className={`flex w-full flex-col justify-center ${gap}`}>
                    <div className={`flex flex-wrap items-end justify-center ${gap}`}>
                        <div className={`flex min-w-48 flex-1 flex-col ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Search
                            </Text>

                            <SearchInput
                                id="xread-search"
                                value={search}
                                onChange={(event) => onSearchChange(event.target.value)}
                            />
                        </div>
                        <div className={`flex min-w-48 flex-1 flex-col ${gap}`}>
                            <SelectInput
                                id="xread-payment-method"
                                label="Payment Methods"
                                className="w-full"
                                options={PAYMENT_METHODS}
                                name="paymentMethod"
                                defaultValue={paymentMethod}
                                onChange={(event) => onPaymentMethodChange(event.target.value)}
                            ></SelectInput>
                        </div>
                        <Button size="medium" leftIcon={PrintOutlinedIcon} onClick={onPrint}>
                            Print
                        </Button>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
}

function CategoryPill({ label }: { label: string }) {
    return (
        <div className="w-fit rounded-full px-4 py-1 text-small-description font-bold border border-slate-light text-slate-dark">
            {label}
        </div>
    );
}

function XREAD_Table({
    transactions,
    onView,
}: {
    transactions: TransactionEntry[];
    onView: (receiptNo: string) => void;
}) {
    return (
        <Card isGlass={false}>
            <Card.Header>
                <Text size="big" variant="crimson" weight="extraBold">
                    Reference Table
                </Text>
            </Card.Header>
            <Card.Body removePadding bordered={false}>
                <Table
                    bordered={false}
                    pagination={{
                        bgVariant: "cream-muted",
                        borderVariant: "brown",
                        borderedTop: true,
                        maxItems: 6,
                        textSize: "description",
                        textVariant: "crimson",
                        textWeight: "medium",
                    }}
                    pageKey="employee_page"
                    rounded={false}
                    shadow
                >
                    <Table.Row borderedBottom>
                        <Table.Header text="Date" />
                        <Table.Header text="Time" />
                        <Table.Header text="Receipt No." />
                        <Table.Header text="Payment Method" />
                        <Table.Header text="Amount" />
                        <Table.Header text="Details" />
                    </Table.Row>
                    {transactions.map((entry) => (
                        <Table.Row key={entry.id}>
                            <Table.Data text={formatManilaDate(entry.dateofTransaction)} />
                            <Table.Data text={formatManilaTime(entry.dateofTransaction)} />
                            <Table.Data text={formatTransactionId(entry.id)} />
                            <Table.Data>
                                <div className="flex justify-center">
                                    <CategoryPill label={paymentMethodLabel(entry.paymentMethod)} />
                                </div>
                            </Table.Data>

                            <Table.Data text={"₱ " + formatMoney(entry.totalPrice)} />
                            <Table.Data>
                                <Button
                                    type="button"
                                    size="small"
                                    variant="secondary"
                                    onClick={() => onView(String(entry.id))}
                                >
                                    VIEW
                                </Button>
                            </Table.Data>
                        </Table.Row>
                    ))}
                </Table>
            </Card.Body>
        </Card>
    );
}

export function Cashier_XRead() {
    const navigate = useNavigatePage();
    const { user } = useGlobalContext();
    const userId = user?.id;
    const [from, setFrom] = useState(() => manilaTodayString());
    const [to, setTo] = useState(() => manilaTodayString());
    const [search, setSearch] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("all");

    // The full branch-scoped list is fetched once; date/payment/search
    // filters are applied client-side, so changing them never refetches.
    // Loading/error are derived from the last settled fetch key.
    const fetchKey = `${userId ?? ""}`;
    const [allTransactions, setAllTransactions] = useState<TransactionEntry[]>([]);
    const [settledFetchKey, setSettledFetchKey] = useState<string | null>(null);
    const [fetchError, setFetchError] = useState<{ key: string; message: string } | null>(null);

    useEffect(() => {
        let active = true;

        getCashierTransactions()
            .then((result) => {
                if (active) setAllTransactions(result.transactions);
            })
            .catch((error) => {
                if (active) {
                    setFetchError({
                        key: fetchKey,
                        message: error instanceof Error ? error.message : "Unable to load transactions.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledFetchKey(fetchKey);
            });

        return () => {
            active = false;
        };
    }, [fetchKey]);

    const isLoading = settledFetchKey !== fetchKey;
    const error = fetchError?.key === fetchKey ? fetchError.message : "";

    const transactions = filterCashierTransactions(allTransactions, { userId, from, to, paymentMethod, search });

    const buildQuery = () => {
        const query = new URLSearchParams({ from, to, paymentMethod, search });
        return query.toString();
    };

    const currentParams: CashierXReadParams = { from, to, paymentMethod, search };
    const outletContext: CashierXReadOutletContext = {
        transactions: isLoading || error ? [] : transactions,
        params: isLoading || error ? null : currentParams,
    };

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <div className="flex flex-row items-start justify-between gap-4">
                    <PageHeader
                        headerText="X-Read"
                        descriptionText="Review shift readings and reference transactions."
                    />
                    <Button
                        variant="main"
                        size="medium"
                        leftIcon={LogoutOutlinedIcon}
                        onClick={() => navigate(ROUTES.CASHIER.xReadEndShift)}
                    >
                        End Shift
                    </Button>
                </div>
                <Date_Section
                    from={from}
                    to={to}
                    search={search}
                    paymentMethod={paymentMethod}
                    onFromChange={setFrom}
                    onToChange={setTo}
                    onSearchChange={setSearch}
                    onPaymentMethodChange={setPaymentMethod}
                    onView={() => navigate(`${ROUTES.CASHIER.xReadReport}?${buildQuery()}`)}
                    onPrint={() => navigate(`${ROUTES.CASHIER.xReadPrint}?${buildQuery()}`)}
                />
                {isLoading && <Text variant="brown">Loading transactions...</Text>}
                {error && (
                    <Text variant="crimson" role="alert">
                        {error}
                    </Text>
                )}
                {!isLoading && !error && transactions.length === 0 && (
                    <Text variant="brown" align="center">
                        No completed transactions found for the selected filters.
                    </Text>
                )}
                {!isLoading && !error && transactions.length > 0 && (
                    <XREAD_Table
                        transactions={transactions}
                        onView={(receiptNo) => navigate(ROUTES.CASHIER.xReadTransactionView(receiptNo))}
                    />
                )}
            </Card.Body>

            <Outlet context={outletContext} />
        </Card>
    );
}

export default Cashier_XRead;
