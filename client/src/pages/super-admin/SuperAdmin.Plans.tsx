import { useEffect, useState } from "react";

import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import { Outlet } from "react-router";
import { PageHeader } from "../../components/PageHeader";

// Temp Types
import type { Plan } from "../../components/popups/super-admins/PlansPopups";

// Test Data
import { MOCK_PLANS } from "../../TESTINGDATA/subscriptionPlans";
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// Icons
import DriveFileRenameOutlineOutlinedIcon from "@mui/icons-material/DriveFileRenameOutlineOutlined";
import DeleteForeverOutlinedIcon from "@mui/icons-material/DeleteForeverOutlined";
import AddIcon from "@mui/icons-material/Add";

/* ---------- Helpers ---------- */

function formatPrice(n: number) {
    return `₱ ${n.toLocaleString("en-PH")}`;
}

function formatDuration(days: number) {
    if (days === 30) return "/ mo";
    if (days === 365) return "/ yr";
    return `/ ${days} days`;
}

/* ---------- Page ---------- */

export function SuperAdmin_Plans() {
    // Used for redirecting
    const useNavigate = useNavigatePage();

    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // TODO: swap for real fetch, e.g. getPlans().then(setPlans)
        setPlans(MOCK_PLANS);
        setLoading(false);
    }, []);

    // TODO: each handler should call the API first, then update state on success.
    const handleAdd = () => {
        useNavigate(ROUTES.SUPER_ADMIN.plansAdd);
    };

    const handleEdit = (id: string) => {
        useNavigate(ROUTES.SUPER_ADMIN.plansEdit(id));
    };

    const handleDelete = (id: string) => {
        useNavigate(ROUTES.SUPER_ADMIN.plansDelete(id));
    };

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-6 py-6 px-10">
                <PageHeader headerText="Plans" descriptionText="Manage subscription plans and pricing." />

                <Card isGlass={false}>
                    <Card.Header
                        toggleRightButton
                        rightButton={
                            <Button onClick={handleAdd} size="medium" leftIcon={AddIcon}>
                                Add Plan
                            </Button>
                        }
                        bordered
                    >
                        <Text size="bigger" weight="extraBold" variant="crimson">
                            Subscriptions
                        </Text>
                    </Card.Header>

                    <Card.Body className="flex flex-col gap-4">
                        {loading ? (
                            <Text>Loading plans…</Text>
                        ) : plans.length === 0 ? (
                            <Text>No plans yet. Click “Add Plan” to create one.</Text>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                {plans.map((plan) => (
                                    <Card key={plan.id} isGlass={false}>
                                        <Card.Body className="flex flex-col gap-3">
                                            <Text size="big" weight="bold" variant="maroon">
                                                {plan.name}
                                            </Text>
                                            <Text size="description" variant="slate-dark">
                                                {plan.description}
                                            </Text>
                                            <div className="flex items-end gap-2">
                                                <Text size="bigger" weight="extraBold" variant="slate-dark">
                                                    {formatPrice(plan.price)}
                                                </Text>
                                                <Text size="normal" variant="slate-dark">
                                                    {formatDuration(plan.durationDays)}
                                                </Text>
                                            </div>
                                            <Text size="description" variant="slate-dark" weight="medium">
                                                Get Started With:
                                            </Text>
                                            <ul className="flex list-none flex-col gap-2">
                                                <li>
                                                    <Text size="normal" variant="slate-dark">
                                                        ✓ {plan.branches === 1 ? "1 Branch" : `Up to ${plan.branches} Branches`}
                                                    </Text>
                                                </li>
                                                <li>
                                                    <Text size="normal" variant="slate-dark">
                                                        ✓ {plan.hqAdmins} HQ Admin
                                                    </Text>
                                                </li>
                                                <li>
                                                    <Text size="normal" variant="slate-dark">
                                                        ✓ {plan.cashiers} Cashier
                                                    </Text>
                                                </li>
                                                <li>
                                                    <Text size="normal" variant="slate-dark">
                                                        ✓ {plan.branchManagers} Branch Manager
                                                    </Text>
                                                </li>
                                            </ul>
                                            <div className="flex gap-4 pt-2">
                                                <Button
                                                    className="flex-1"
                                                    onClick={() => handleEdit(String(plan.id))}
                                                    variant="secondary"
                                                    leftIcon={DriveFileRenameOutlineOutlinedIcon}
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    className="flex-1"
                                                    onClick={() => handleDelete(String(plan.id))}
                                                    leftIcon={DeleteForeverOutlinedIcon}
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default SuperAdmin_Plans;
