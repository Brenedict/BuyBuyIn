// General Import
import { useMemo } from "react";
import { Form, Outlet, useLoaderData } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import { TableFilterBar } from "../../components/TableFilterBar";
import { PageHeader } from "../../components/PageHeader";

// Material UI Icons
import FilterListIcon from "@mui/icons-material/FilterList";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import StorefrontIcon from "@mui/icons-material/Storefront";

// Utils
import { formatFullDate } from "../../utils/dateUtils";
import { formatBranchId } from "../../utils/formatId";

// Hooks
import { useFormSearchParams } from "../../hooks/useFormSearchParams";
import useNavigatePage from "../../hooks/useNavigatePage";

// Routes
import { ROUTES } from "../../routes/Routes";

// Types
import type { HQSubscriptionPageData } from "@buybuyin/shared/schema/subscription";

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

type BranchRow = HQSubscriptionPageData["branches"][number];

export default function HQ_SubscriptionDetails() {
    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <PageHeader
                    headerText="Subscription Details"
                    descriptionText="Monitor and manage branch subscriptions."
                />
                <CurrentPlanSection />

                <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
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
    const data = useLoaderData() as HQSubscriptionPageData;
    const subscription = data.subscription;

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
                            {subscription?.packageName ?? "No active plan"}
                        </Text>

                        {subscription && (
                            <div className="rounded-xl bg-crimson px-3 py-1 text-small-description font-bold text-cream">
                                {subscription.duration} month{subscription.duration === 1 ? "" : "s"}
                            </div>
                        )}
                    </div>

                    {!subscription && (
                        <Text size="description" variant="slate-light">
                            No subscription is currently active for this business.
                        </Text>
                    )}
                </div>

                <div className="flex flex-col gap-2 text-right">
                    <div className="flex justify-end gap-8">
                        <Text variant="slate-light">Next Billing Date</Text>
                        <Text weight="bold">
                            {subscription?.expiresAt ? formatFullDate(new Date(subscription.expiresAt)) : "—"}
                        </Text>
                    </div>

                    <div className="flex justify-end gap-8">
                        <Text variant="slate-light">Payment Method</Text>
                        <Text weight="bold">
                            {data.paymentMethod
                                ? `•••• ${data.paymentMethod.cardLast4}`
                                : "Not configured"}
                        </Text>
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
    const data = useLoaderData() as HQSubscriptionPageData;
    const { values, handleChange } = useFormSearchParams({ search: "", status: "" });

    const filteredBranches = useMemo(
        () =>
            data.branches.filter((branch: BranchRow) => {
                const matchesSearch = branch.location.toLowerCase().includes(values.search.toLowerCase());
                const status = branch.isActive ? "active" : "inactive";
                const matchesStatus = values.status === "" || values.status === "all" || status === values.status;
                return matchesSearch && matchesStatus;
            }),
        [data.branches, values.search, values.status]
    );

    return (
        <Card isGlass={false} className="min-w-0 flex-1">
            <Card.Header bordered>
                <Text weight="bold" size="big" variant="crimson">
                    Branch Subscriptions
                </Text>
            </Card.Header>

            <Card.Body className="flex gap-4 px-6 py-5">
                <Form onChange={handleChange} className="grow">
                    <TableFilterBar
                        isComplex={false}
                        searchName="search"
                        searchDefaultValue={values.search}
                        searchPlaceholder="Search branch name"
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

                {filteredBranches.map((branch: BranchRow) => {
                    const status: BranchStatusProps["status"] = branch.isActive ? "active" : "inactive";
                    return (
                        <Table.Row key={branch.id}>
                            <Table.Data text={formatBranchId(branch.id)} className="w-[25%]" />
                            <Table.Data text={branch.location} className="w-[50%]" />
                            <Table.Data className="w-[25%]">
                                <div className="flex justify-center">
                                    <BranchStatusBadge status={status} />
                                </div>
                            </Table.Data>
                        </Table.Row>
                    );
                })}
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
    const data = useLoaderData() as HQSubscriptionPageData;
    const totalBranches = data.branches.length;
    const activeBranches = data.branches.filter((branch) => branch.isActive).length;
    const inactiveBranches = totalBranches - activeBranches;

    return (
        <div className="flex w-full flex-col gap-4 xl:w-[22rem] xl:shrink-0">
            <StatCard
                icon={StorefrontIcon}
                badgeIcon={CheckCircleIcon}
                badgeVariant="active"
                count={activeBranches}
                label="Active Branches"
            />

            <StatCard
                icon={StorefrontIcon}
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

                <Text size="normal" variant="brown" weight="medium">
                    {label}
                </Text>
            </Card.Body>
        </Card>
    );
}
