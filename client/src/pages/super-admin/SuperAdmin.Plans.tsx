import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import { Outlet, useLoaderData } from "react-router";

// BuyBuyin Shared Imports
import type { SubscriptionPlanEntry } from "@buybuyin/shared/schema/subscription";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

function formatPrice(n: number) {
    return `₱ ${n.toLocaleString("en-PH")}`;
}

function formatDuration(months: number) {
    if (months === 1) return "/ month";
    return `/ ${months} months`;
}

function formatAccountLimit(limit: number) {
    return limit === 1 ? "1 account" : `${limit} accounts`;
}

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
        <Card>
            <Card.Body className="flex flex-col gap-6">
                <h1 className="text-4xl font-bold text-[#c93a23] [text-shadow:0_4px_8px_rgba(0,0,0,0.15)]">Plans</h1>

                <Card>
                    <Card.Body className="flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-[#c93a23]">Subscriptions</h2>
                            <Button onClick={handleAdd}>Add Plan</Button>
                        </div>

                        {plans.length === 0 ? (
                            <Text>No plans yet. Click "Add Plan" to create one.</Text>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                {plans.map((plan) => (
                                    <Card key={plan.id}>
                                        <Card.Body className="flex flex-col gap-3">
                                            <h3 className="text-[22px] text-[#7a2214]">{plan.packageName}</h3>
                                            <p className="text-[9px] text-[#2b1a16]">{plan.description ?? "—"}</p>
                                            <p className="font-mono text-3xl font-bold text-[#2b1a16]">
                                                {formatPrice(plan.baseCost)}{" "}
                                                <span className="text-base font-normal">
                                                    {formatDuration(plan.duration)}
                                                </span>
                                            </p>
                                            <p className="text-[9px] text-[#2b1a16]">Get Started With:</p>
                                            <ul className="flex flex-col gap-2 text-[15px] text-[#2b1a16]">
                                                <li>
                                                    ✓{" "}
                                                    {plan.numberBranches === 1
                                                        ? "1 Branch"
                                                        : `Up to ${plan.numberBranches} Branches`}
                                                </li>
                                                <li>✓ {formatAccountLimit(plan.hqAdminAccountLimit)} HQ Admin</li>
                                                <li>✓ {formatAccountLimit(plan.cashierAccountLimit)} Cashier</li>
                                                <li>
                                                    ✓ {formatAccountLimit(plan.branchManagerAccountLimit)} Branch Manager
                                                </li>
                                            </ul>
                                            <div className="flex gap-4">
                                                <Button
                                                    className="flex-1"
                                                    onClick={() => handleEdit(plan.id)}
                                                    variant="secondary"
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    className="flex-1"
                                                    onClick={() => handleDelete(plan.id)}
                                                    disabled={plan.isBase}
                                                    title={
                                                        plan.isBase
                                                            ? "Base plans cannot be deleted"
                                                            : "Delete this plan"
                                                    }
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                            {plan.isBase && (
                                                <Text size="description" variant="brown">
                                                    Permanent base plan
                                                </Text>
                                            )}
                                        </Card.Body>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </Card.Body>

            {
                // Displays all global and page popups
                <Outlet />
            }
        </Card>
    );
}

export default SuperAdmin_Plans;