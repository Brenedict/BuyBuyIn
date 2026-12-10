// General Imports
import { Outlet, useLoaderData } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import Table from "../../components/Table";
import { EditManageButtons } from "../../components/partials/TablePartials";

// Icons
import AddIcon from "@mui/icons-material/Add";

// Routes
import { ROUTES } from "../../routes/Routes";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";

// API Services
import type { BusinessSubscriptionListEntry } from "@buybuyin/shared/schema/subscription";

const subscriptionStatus = (entry: BusinessSubscriptionListEntry): string => {
    if (!entry.subscription) return "No Subscription";
    if (entry.subscription.isDisabled) return "Disabled";
    return entry.isActive ? "Active" : "Expired";
};

const formatExpiry = (entry: BusinessSubscriptionListEntry): string => {
    if (!entry.subscription) return "—";

    return new Date(entry.subscription.expiresAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export function SuperAdmin_Subscriptions() {
    // Used for redirecting
    const navigate = useNavigatePage();

    const subscriptions = useLoaderData<BusinessSubscriptionListEntry[]>();

    const handleAdd = () => navigate(ROUTES.SUPER_ADMIN.subscriptionsAdd, true);

    const handleEdit = (id: string | number) => () => navigate(ROUTES.SUPER_ADMIN.subscriptionsEdit(String(id)), true);

    const handleManage = (id: string | number) => () =>
        navigate(ROUTES.SUPER_ADMIN.subscriptionsManage(String(id)), true);

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-6 py-6 px-10">
                <PageHeader headerText="Subscriptions" descriptionText="Manage business subscription assignments." />

                <Card isGlass={false}>
                    <Card.Header
                        toggleRightButton
                        rightButton={
                            <Button size="medium" variant="main" onClick={handleAdd} leftIcon={AddIcon}>
                                Add Business Subscription
                            </Button>
                        }
                        bordered
                    >
                        <Text size="bigger" weight="extraBold" variant="crimson">
                            Subscriptions
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding bordered={false}>
                        <Table
                            bordered={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 6,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Business" />
                                <Table.Header text="Location" />
                                <Table.Header text="Plan" />
                                <Table.Header text="Expires At" />
                                <Table.Header text="Subscription Status" />
                                <Table.Header text="Actions" />
                            </Table.Row>

                            {subscriptions.map((entry) => (
                                <Table.Row key={entry.business.id}>
                                    <Table.Data size="normal" text={entry.business.name} />
                                    <Table.Data size="normal" text={entry.business.location} />
                                    <Table.Data size="normal" text={entry.subscription?.packageName ?? "—"} />
                                    <Table.Data size="normal" text={formatExpiry(entry)} />
                                    <Table.Data size="normal" text={subscriptionStatus(entry)} />
                                    <Table.Data>
                                        <EditManageButtons
                                            id={entry.business.id}
                                            handleEdit={handleEdit}
                                            handleManage={handleManage}
                                        />
                                    </Table.Data>
                                </Table.Row>
                            ))}
                        </Table>
                    </Card.Body>
                </Card>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default SuperAdmin_Subscriptions;