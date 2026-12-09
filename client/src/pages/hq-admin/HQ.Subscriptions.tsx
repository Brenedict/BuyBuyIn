// General Import
import { useMemo } from "react";
import { Form, Outlet } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import SearchInput from "../../components/inputs/SearchInput";
import { PageHeader } from "../../components/PageHeader";

// Material UI Icons
import AddIcon from "@mui/icons-material/Add";
import FilterListIcon from "@mui/icons-material/FilterList";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import StorefrontIcon from "@mui/icons-material/Storefront";

// Utils
import { formatFullDate } from "../../utils/dateUtils";

// Test Data
import { HQ_SUBSCRIPTION, HQ_BRANCH_SUBSCRIPTIONS } from "../../TESTINGDATA/subscriptionsData";
import type { BranchSubscription } from "../../TESTINGDATA/subscriptionsData";

// Hooks
import { useFormSearchParams } from "../../hooks/useFormSearchParams";
import useNavigatePage from "../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../routes/Routes";

interface BranchStatusProps {
    status: "active" | "inactive";
}

interface StatCardProps {
    icon: React.ElementType;
    badgeIcon?: React.ElementType;
    badgeVariant?: "active" | "inactive";
    count: number;
    label: string;
    caption?: string;
}

export default function HQ_SubscriptionDetails() {
    return (
        <Card isGlass={true} dropShadow={true} className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <PageHeader
                    headerText="Subscription Details"
                    descriptionText="Monitor and manage branch subscriptions."
                />
                <CurrentPlanSection />

                <div className="flex items-start gap-6">
                    <BranchSubscriptionSection />
                    <BranchStatsSection />
                </div>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

function CurrentPlanSection() {
    const navigate = useNavigatePage();

    // Test data containing the current HQ subscription plan
    const testPlan = HQ_SUBSCRIPTION;

    return (
        <Card isGlass={false} dropShadow={false} className="w-full">
            <Card.Body className="flex items-start justify-between gap-6">
                <div className="flex flex-col gap-2">
                    <Text align="left" font="default" size="bigger" variant="crimson" weight="medium">
                        HQ CURRENT PLAN
                    </Text>

                    <div className="flex items-center gap-3">
                        <StorefrontIcon className="text-crimson" fontSize="large" />

                        <Text align="left" font="default" size="larger" variant="crimson" weight="extraBold">
                            {testPlan?.planName}
                        </Text>

                        <div className="rounded-xl bg-crimson px-3 py-1 text-small-description font-bold text-cream">
                            {testPlan?.billingCycle}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-2 text-right">
                    <div className="flex justify-end gap-8">
                        <Text variant="slate-light">Next Billing Date</Text>
                        <Text weight="bold">{formatFullDate(new Date(testPlan?.nextBillingDate))}</Text>
                    </div>

                    <div className="flex justify-end gap-8">
                        <Text variant="slate-light">Payment Method</Text>
                        <Text weight="bold">{testPlan?.paymentMethod}</Text>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsManageBilling, true)}
                        className="mt-5 cursor-pointer self-end border-none bg-transparent p-0 text-larger-description font-larger text-crimson shadow-none hover:underline "
                    >
                        MANAGE BILLING
                    </button>
                </div>
            </Card.Body>
        </Card>
    );
}

function BranchSubscriptionSection() {
    const navigate = useNavigatePage();
    const { values, handleChange } = useFormSearchParams({ search: "", status: "" });

    // Filters the branch list based on the search and status params
    const filteredBranches = useMemo(
        () =>
            HQ_BRANCH_SUBSCRIPTIONS.filter(
                (branch: BranchSubscription) =>
                    branch.branchName.toLowerCase().includes(values.search.toLowerCase()) &&
                    (values.status === "" || values.status === "all" || branch.status === values.status)
            ),
        [values.search, values.status]
    );

    return (
        <Card isGlass={false} dropShadow={false} className="w-[70%]">
            <Card.Header
                toggleRightButton
                rightButton={
                    <Button
                        type="button"
                        size="medium"
                        variant="main"
                        leftIcon={AddIcon}
                        className="border-none shadow-none"
                        onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsBranchAdd, true)}
                    >
                        Add Branch
                    </Button>
                }
                bordered
            >
                <Text weight="bold" size="big" variant="crimson">
                    Branch Subscription
                </Text>
            </Card.Header>

            <Card.Body className="flex gap-4">
                <Form onChange={handleChange} className="grow">
                    <SearchInput
                        disabled={false}
                        hidden={false}
                        id="hq_brName_search"
                        label=""
                        name="search"
                        defaultValue={values.search}
                        onChange={() => {}}
                        placeholder="Search Branch Name"
                    />
                </Form>

                <Button
                    type="button"
                    variant="grey"
                    leftIcon={FilterListIcon}
                    className="h-full border-none shadow-none"
                    size="medium"
                    onClick={() => navigate(ROUTES.HQ_ADMIN.subscriptionsFilterStatus, true)}
                >
                    Filter Status
                </Button>
            </Card.Body>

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
                rounded={false}
                shadow={false}
            >
                <Table.Row borderedBottom>
                    <Table.Header text="Branch" className="w-[25%] text-center" />
                    <Table.Header text="Location" className="w-[50%] text-center" />
                    <Table.Header text="Status" className="w-[25%] text-center" />
                </Table.Row>

                {filteredBranches.map((branch: BranchSubscription) => (
                    <Table.Row key={branch.id}>
                        <Table.Data text={branch.branchName} className="w-[25%]"></Table.Data>

                        <Table.Data text={branch.branchAddress} className="w-[50%]"></Table.Data>

                        <Table.Data className="w-[25%]">
                            <div className="flex justify-center">
                                <BranchStatusBadge status={branch.status as BranchStatusProps["status"]} />
                            </div>
                        </Table.Data>
                    </Table.Row>
                ))}
            </Table>
        </Card>
    );
}

function BranchStatusBadge({ status }: BranchStatusProps) {
    const statusClass: Record<BranchStatusProps["status"], string> = {
        active: "border border-crimson text-crimson",
        inactive: "bg-crimson text-cream",
    };

    return (
        <div className={`w-fit rounded-full px-4 py-1 text-small-description font-bold ${statusClass[status]}`}>
            {status === "active" ? "Active" : "Inactive"}
        </div>
    );
}

function BranchStatsSection() {
    // Derives the branch counts straight from the test data
    const totalBranches = HQ_BRANCH_SUBSCRIPTIONS.length;

    const activeBranches = HQ_BRANCH_SUBSCRIPTIONS.filter(
        (branch: BranchSubscription) => branch.status === "active"
    ).length;

    const inactiveBranches = totalBranches - activeBranches;

    return (
        <div className="flex w-[30%] flex-col gap-4">
            <StatCard
                icon={StorefrontIcon}
                badgeIcon={CheckCircleIcon}
                badgeVariant="active"
                count={activeBranches}
                label="Active Branches"
                //caption="+3 this month"
            />

            <StatCard
                icon={StorefrontIcon}
                //badgeIcon={CancelIcon}
                badgeVariant="inactive"
                count={inactiveBranches}
                label="Inactive Branches"
            />

            <StatCard icon={StorefrontIcon} count={totalBranches} label="Total Branches" />
        </div>
    );
}

function StatCard({ icon: Icon, badgeIcon: BadgeIcon, badgeVariant, count, label, caption }: StatCardProps) {
    const badgeClass: Record<NonNullable<StatCardProps["badgeVariant"]>, string> = {
        active: "text-crimson",
        inactive: "text-crimson",
    };

    return (
        <Card isGlass={false} dropShadow={false} className="relative">
            <Card.Body className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cream">
                        <Icon className="text-crimson" fontSize="medium" />
                    </div>

                    {caption && (
                        <Text align="right" size="description" variant="crimson">
                            {caption}
                        </Text>
                    )}
                </div>

                {BadgeIcon && badgeVariant && (
                    <BadgeIcon className={`absolute right-2 top-2 ${badgeClass[badgeVariant]}`} fontSize="small" />
                )}

                <Text weight="extraBold" size="larger" variant="crimson">
                    {count}
                </Text>

                <Text weight="bold" size="description" variant="crimson">
                    {label.toUpperCase()}
                </Text>
            </Card.Body>
        </Card>
    );
}
