import { useState } from "react";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import GeneralInput from "../../components/inputs/GeneralInput";
import { Outlet } from "react-router";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import Table from "../../components/Table";
import { PageHeader } from "../../components/PageHeader";

//Mock Data
import { TABLE_XREAD } from "../../TESTINGDATA/xreadData";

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

function toDateInputValue(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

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
    transactions: typeof TABLE_XREAD;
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
                        <Table.Header text="Reference No." />
                        <Table.Header text="Payment Method" />
                        <Table.Header text="Amount" />
                        <Table.Header text="Details" />
                    </Table.Row>
                    {transactions.map((entry) => (
                        <Table.Row key={entry.receiptNo}>
                            <Table.Data text={entry.date} />
                            <Table.Data text={entry.time} />
                            <Table.Data text={entry.receiptNo} />
                            <Table.Data text={entry.refNo} />
                            <Table.Data>
                                <div className="flex justify-center">
                                    <CategoryPill label={entry.paymentMethod} />
                                </div>
                            </Table.Data>

                            <Table.Data text={"₱ " + entry.amount} />
                            <Table.Data>
                                <Button
                                    type="button"
                                    size="small"
                                    variant="secondary"
                                    onClick={() => onView(entry.receiptNo)}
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
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [search, setSearch] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("all");
    const transactions = TABLE_XREAD.filter((entry) => {
        const dateValue = toDateInputValue(entry.date);
        const matchesDate = (!from || (dateValue && dateValue >= from)) && (!to || (dateValue && dateValue <= to));
        const matchesPayment = paymentMethod === "all" || entry.paymentMethod === paymentMethod;
        const searchValue = search.trim().toLowerCase();
        const matchesSearch =
            !searchValue ||
            [entry.receiptNo, entry.refNo, entry.paymentMethod].some((value) =>
                value.toLowerCase().includes(searchValue)
            );
        return matchesDate && matchesPayment && matchesSearch;
    });
    const buildQuery = () => {
        const query = new URLSearchParams({ from, to, paymentMethod });
        return query.toString();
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
                <XREAD_Table
                    transactions={transactions}
                    onView={(receiptNo) => navigate(ROUTES.CASHIER.xReadTransactionView(receiptNo))}
                />
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default Cashier_XRead;
