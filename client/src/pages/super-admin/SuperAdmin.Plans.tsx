import type { ReactNode } from "react";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import { Outlet, useLoaderData } from "react-router";
import { PageHeader } from "../../components/PageHeader";

// BuyBuyin Shared Imports
import type { SubscriptionPlanEntry } from "@buybuyin/shared/schema/subscription";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// Icons
import DriveFileRenameOutlineOutlinedIcon from "@mui/icons-material/DriveFileRenameOutlineOutlined";
import DeleteForeverOutlinedIcon from "@mui/icons-material/DeleteForeverOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/Add";

/* ---------- Helpers ---------- */

const formatPrice = (amount: number) => amount.toLocaleString("en-PH", { minimumFractionDigits: 0 });

function formatDuration(months: number) {
    if (months === 1) return "/ month";
    return `/ ${months} months`;
}

/* ---------- Plan pieces ---------- */

function PlanFeature({ children }: { children: ReactNode }) {
    return (
        <li className="flex items-center gap-2.5 border-b border-slate-dark/10 py-2.5 last:border-b-0">
            <CheckCircleIcon aria-hidden className="shrink-0 text-crimson" fontSize="small" />
            <span className="text-description leading-snug text-slate-dark">{children}</span>
        </li>
    );
}

function PlanLimit({
    prefix,
    count,
    singular,
    plural,
}: {
    prefix?: string;
    count: number;
    singular: string;
    plural: string;
}) {
    return (
        <PlanFeature>
            {prefix && <span className="font-bold">{prefix} </span>}
            <span className="font-bold">{count}</span> {count === 1 ? singular : plural}
        </PlanFeature>
    );
}

function PlanCard({
    plan,
    onEdit,
    onDelete,
    featured = false,
}: {
    plan: SubscriptionPlanEntry;
    onEdit: (id: number) => void;
    onDelete: (id: number) => void;
    featured?: boolean;
}) {
    return (
        <Card
            isGlass={false}
            dropShadow={false}
            className={`flex h-full w-full min-w-0 flex-col ${featured ? "shadow-xl ring-2 ring-crimson xl:scale-[1.02]" : ""}`}
        >
            <Card.Body removePadding className="flex h-full flex-col gap-5 p-6">
                {/* Name + base plan badge */}
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                        <Text size="big" weight="extraBold" variant="maroon" className="leading-tight">
                            {plan.packageName}
                        </Text>
                        <p className="line-clamp-2 min-h-10 text-description leading-snug text-brown">
                            {plan.description ?? "Subscription plan"}
                        </p>
                    </div>

                    {plan.isBase && (
                        <span
                            title="Base plans can be edited but never deleted"
                            className="shrink-0 rounded-full border border-crimson/40 bg-crimson/10 px-2.5 py-0.5 text-small-description font-bold text-crimson"
                        >
                            Base plan
                        </span>
                    )}
                </div>

                {/* Price */}
                <div className="flex flex-col gap-1">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-1">
                        <span className="text-medium font-bold text-crimson">₱</span>
                        <span className="text-large font-extrabold leading-none tracking-tight text-slate-dark tabular-nums">
                            {formatPrice(plan.baseCost)}
                        </span>
                        <span className="text-description font-medium text-slate-light">
                            {formatDuration(plan.duration)}
                        </span>
                    </div>

                    <Text size="small" variant="slate-light">
                        {plan.additionalBranchCost > 0
                            ? `₱${formatPrice(plan.additionalBranchCost)} per additional branch`
                            : "No charge for additional branches"}
                    </Text>
                </div>

                {/* What the plan includes */}
                <ul className="flex list-none flex-col">
                    <PlanLimit
                        prefix={plan.numberBranches > 1 ? "Up to" : undefined}
                        count={plan.numberBranches}
                        singular="branch"
                        plural="branches"
                    />
                    <PlanLimit
                        count={plan.hqAdminAccountLimit}
                        singular="HQ admin account"
                        plural="HQ admin accounts"
                    />
                    <PlanLimit
                        count={plan.branchManagerAccountLimit}
                        singular="branch manager account"
                        plural="branch manager accounts"
                    />
                    <PlanLimit
                        count={plan.cashierAccountLimit}
                        singular="cashier account"
                        plural="cashier accounts"
                    />
                </ul>

                {/* Actions */}
                <div className="mt-auto flex min-w-0 items-stretch gap-2 pt-1">
                    <Button
                        type="button"
                        size="normal"
                        className="flex-1"
                        leftIcon={DriveFileRenameOutlineOutlinedIcon}
                        onClick={() => onEdit(plan.id)}
                    >
                        Edit
                    </Button>
                    <span
                        className="flex flex-1"
                        title={plan.isBase ? "Base plans cannot be deleted" : "Delete this plan"}
                    >
                        <Button
                            type="button"
                            size="normal"
                            variant="secondary"
                            className="w-full"
                            leftIcon={DeleteForeverOutlinedIcon}
                            disabled={plan.isBase}
                            onClick={() => onDelete(plan.id)}
                        >
                            Delete
                        </Button>
                    </span>
                </div>
            </Card.Body>
        </Card>
    );
}

/* ---------- Page ---------- */

export function SuperAdmin_Plans() {
    // Used for redirecting
    const navigate = useNavigatePage();

    const plans = useLoaderData<SubscriptionPlanEntry[]>();

    const handleAdd = () => {
        navigate(ROUTES.SUPER_ADMIN.plansAdd);
    };

    const handleEdit = (id: number) => {
        navigate(ROUTES.SUPER_ADMIN.plansEdit(String(id)));
    };

    const handleDelete = (id: number) => {
        navigate(ROUTES.SUPER_ADMIN.plansDelete(String(id)));
    };

    return (
        <Card className="w-full min-w-0">
            <Card.Body className="flex flex-col gap-8 px-4 py-6 sm:px-6 lg:px-10">
                <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
                    <PageHeader headerText="Plans" descriptionText="Manage subscription plans and pricing." />

                    <Button onClick={handleAdd} size="medium" leftIcon={AddIcon}>
                        Add Plan
                    </Button>
                </div>

                {plans.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-dark/30 bg-cream/50 px-6 py-16 text-center">
                        <Text size="bigger" weight="bold" variant="maroon">
                            No plans yet
                        </Text>
                        <Text size="description" variant="brown">
                            Add your first plan so businesses can start subscribing.
                        </Text>
                    </div>
                ) : (
                    <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {/* Plans load ordered by base cost (Basic/Pro/Enterprise in seed), so index 1 is the middle tier. */}
                        {plans.map((plan, index) => (
                            <PlanCard
                                key={plan.id}
                                plan={plan}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                                featured={index === 1}
                            />
                        ))}
                    </div>
                )}
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default SuperAdmin_Plans;
