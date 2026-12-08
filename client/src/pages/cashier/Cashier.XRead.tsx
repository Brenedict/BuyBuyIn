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

function Date_Section() {
    const gap = "gap-[0.8rem]";
    const paymentMethods = { option1: "Cash", option2: "Card", option3: "E-Cash" };
    return (
        <Card isGlass={false}>
            <Card.Body className="flex flex-col justify-center gap-[2rem]">
                <div className={`flex w-[100%] flex-col justify-center ${gap}`}>
                    <div className={`flex w-[100%] flex-row items-center justify-center ${gap} `}>
                        <div className={`flex w-[40%] flex-col ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Date Range
                            </Text>
                            <GeneralInput type="date"></GeneralInput>
                        </div>
                        <Text className="self-end pb-[0.7rem]">TO</Text>
                        <div className={`flex w-[40%] flex-col ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson" className="invisible">
                                Date Range
                            </Text>
                            <GeneralInput type="date"></GeneralInput>
                        </div>
                        <Button variant="secondary" size="medium" className="self-end" leftIcon={VisibilityOutlinedIcon}>
                            VIEW
                        </Button>
                    </div>
                </div>
                <div className={`flex w-full flex-col justify-center ${gap}`}>
                    <div className={`flex flex-row items-center justify-center ${gap} `}>
                        <div className={`flex w-[40%] flex-col justifty-center ${gap}`}>
                            <Text size="medium" weight="medium" variant="crimson">
                                Search
                            </Text>

                            <SearchInput className="bg-off-white "></SearchInput>
                        </div>
                        <Text className="invisible">TO</Text>
                        <div className={`flex w-[40%] flex-col justifty-center ${gap}`}>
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
                        <Button size="medium" className="self-end" leftIcon={PrintOutlinedIcon}>
                            Print
                        </Button>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
}

function XREAD_Table() {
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
                    </Table.Row>
                    {TABLE_XREAD.map((entry, index) => (
                        <Table.Row key={index}>
                            <Table.Data text={entry.date} />
                            <Table.Data text={entry.time} />
                            <Table.Data text={entry.receiptNo} />
                            <Table.Data text={entry.refNo} />
                            <Table.Data text={entry.paymentMethod} />

                            <Table.Data text={"₱ " + entry.amount} />
                        </Table.Row>
                    ))}
                </Table>
            </Card.Body>
        </Card>
    );
}

export function Cashier_XRead() {
    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <div className="flex flex-row items-start justify-between gap-4">
                    <PageHeader headerText="X-Read" descriptionText="Review shift readings and reference transactions." />
                    <Button variant="main" size="medium" leftIcon={LogoutOutlinedIcon}>
                        End Shift
                    </Button>
                </div>
                <Date_Section></Date_Section>
                <XREAD_Table></XREAD_Table>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default Cashier_XRead;
