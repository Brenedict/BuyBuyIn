import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import GeneralInput from "../../components/inputs/GeneralInput";
import { Outlet } from "react-router";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import Table from "../../components/Table";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../routes/Routes";

//Mock Data
import { TABLE_XREAD } from "../../TESTINGDATA/xreadData";

function Date_Section({ onPrint }: { onPrint: () => void }) {
    const gap = "gap-[0.8rem]";
    const margin = "m-[1rem]";
    const paymentMethods = { option1: "Cash", option2: "Card", option3: "E-Cash" };
    return (
        <Card>
            <Card.Body className={`flex flex-col justify-center gap-[2rem]`}>
                <div className={`flex flex-col justify-center w-[100%] ${gap}`}>
                    <div className={`flex flex-row items-center justify-center w-[100%] ${gap} `}>
                        {/*Didn't use the label because it doesn't align the inputs accurately*/}
                        <div className={`flex flex-col w-[40%] ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Date Range
                            </Text>
                            <GeneralInput type="date"></GeneralInput>
                        </div>
                        <Text className="self-end pb-[0.7rem]">TO</Text>
                        <div className={`flex flex-col w-[40%] ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson" className="invisible">
                                Date Range
                            </Text>
                            <GeneralInput type="date"></GeneralInput>
                        </div>
                        <Button variant="secondary" size="medium" className="self-end">
                            VIEW
                        </Button>
                    </div>
                </div>
                <div className={`flex flex-col justify-center w-full ${gap}`}>
                    <div className={`flex flex-row items-center justify-center ${gap} `}>
                        <div className={`flex flex-col justifty-center ${gap} w-[40%]`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Search
                            </Text>

                            <SearchInput className="bg-off-white "></SearchInput>
                        </div>
                        <Text className="invisible">TO</Text>
                        <div className={`flex flex-col justifty-center ${gap} w-[40%]`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Payment Methods
                            </Text>

                            <SelectInput
                                className="w-[35%]"
                                options={paymentMethods}
                                name="paymentMethods"
                                defaultValue={paymentMethods.option1}
                            ></SelectInput>
                        </div>
                        <Button size="medium" className="self-end" onClick={onPrint}>
                            Print
                        </Button>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
}

function XREAD_Table({ onView }: { onView: (receiptNo: string) => void }) {
    return (
        <Card>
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
                        <Table.Header text="Action" />
                    </Table.Row>
                    {TABLE_XREAD.map((entry) => (
                        <Table.Row key={entry.receiptNo}>
                            <Table.Data text={entry.date} />
                            <Table.Data text={entry.time} />
                            <Table.Data text={entry.receiptNo} />
                            <Table.Data text={entry.refNo} />
                            <Table.Data text={entry.paymentMethod} />
                            <Table.Data text={"₱ " + entry.amount} />
                            <Table.Data>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="small"
                                    onClick={() => onView(entry.receiptNo)}
                                >
                                    View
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

    return (
        <Card>
            <Card.Body className="flex flex-col gap-6">
                <div className="flex flex-row justify-between items-center">
                    <Text size="bigger" variant="crimson" weight="bold">
                        X-Read
                    </Text>
                    <Button
                        type="button"
                        variant="main"
                        size="medium"
                        onClick={() => navigate(ROUTES.CASHIER.xReadEndShift)}
                    >
                        End Shift
                    </Button>
                </div>
            </Card.Body>
            <Card.Body className="flex flex-col gap-[2.7rem]">
                <Date_Section onPrint={() => navigate(ROUTES.CASHIER.xReadPrint)} />
                <XREAD_Table onView={(receiptNo) => navigate(ROUTES.CASHIER.xReadView(receiptNo))} />
            </Card.Body>

            {
                // Displays all global and page popups
                <Outlet />
            }
        </Card>
    );
}

export default Cashier_XRead;
