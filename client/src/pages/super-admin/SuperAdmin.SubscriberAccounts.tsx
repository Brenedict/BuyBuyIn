// General Import
import { Outlet, useLoaderData } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import { PageHeader } from "../../components/PageHeader";

// Hooks & Routes
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// API Services
import type { RegistrationUserEntry } from "@buybuyin/shared/schema/registration";
import { AccountStatusType } from "@buybuyin/shared/prisma/enums";

// Components
import { EditManageButtons } from "../../components/partials/TablePartials";

// Icons
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import AddIcon from "@mui/icons-material/Add";

// Returns true only when the account is unverified and its verification token has actually expired.
// Brand-new accounts (with a live token) and accounts without a token do not get a resend option.
const canResendVerification = (user: RegistrationUserEntry) => {
    if (user.accountStatus !== AccountStatusType.UNVERIFIED) return false;

    if (!user.resetToken || !user.resetTokenExpiresAt) return false;

    return new Date(user.resetTokenExpiresAt) < new Date();
};

function AccountStatusBadge({ status }: { status: string }) {
    const statusClass =
        status === AccountStatusType.ACTIVE
            ? "border border-crimson text-crimson"
            : "border border-slate-light text-slate-light";

    return (
        <div className={`w-fit rounded-full px-4 py-1 text-small-description font-bold ${statusClass}`}>{status}</div>
    );
}

export function SuperAdmin_SubscriberAccounts() {
    const navigate = useNavigatePage();

    const subscribers = useLoaderData<RegistrationUserEntry[]>();

    const handleAdd = () => navigate(ROUTES.SUPER_ADMIN.subscriberAccountsAdd, true);
    const handleEdit = (id: string | number) => () =>
        navigate(ROUTES.SUPER_ADMIN.subscriberAccountsEdit(String(id)), true);
    const handleManage = (id: string | number) => () =>
        navigate(ROUTES.SUPER_ADMIN.subscriberAccountsManage(String(id)), true);
    const handleResend = (id: string | number) => () =>
        navigate(ROUTES.SUPER_ADMIN.subscriberAccountsResend(String(id)), true);

    return (
        <Card className="flex min-h-[calc(100dvh-8.75rem)] w-full flex-col">
            <Card.Body className="ui-stagger flex min-h-0 flex-1 flex-col gap-6 px-10 py-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <PageHeader
                        headerText="Subscriber Accounts"
                        descriptionText="Manage subscriber accounts and verification status."
                    />
                    <Button size="medium" variant="main" onClick={handleAdd} leftIcon={AddIcon}>
                        Add Subscriber
                    </Button>
                </div>

                <Card isGlass={false} className="flex min-h-0 flex-1 flex-col">
                    <Card.Body removePadding bordered={false} className="flex min-h-0 flex-1 flex-col">
                        <Table
                            className="min-h-0 flex-1"
                            bordered={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 8,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Last Name" />
                                <Table.Header text="First Name" />
                                <Table.Header text="Email" />
                                <Table.Header text="Business Name" />
                                <Table.Header text="Status" />
                                <Table.Header text="Actions" />
                            </Table.Row>

                            {subscribers.map((sub) => (
                                <Table.Row key={sub.id}>
                                    <Table.Data size="normal" text={sub.lastName} />
                                    <Table.Data size="normal" text={sub.firstName} />
                                    <Table.Data size="normal" text={sub.email} />
                                    <Table.Data size="normal" text={sub.business?.name ?? "—"} />
                                    <Table.Data>
                                        <div className="flex justify-center">
                                            <AccountStatusBadge status={sub.accountStatus} />
                                        </div>
                                    </Table.Data>
                                    <Table.Data>
                                        <div className="flex items-center justify-center gap-2">
                                            <EditManageButtons
                                                id={sub.id}
                                                handleEdit={handleEdit}
                                                handleManage={handleManage}
                                            />
                                            {canResendVerification(sub) && (
                                                <Button
                                                    variant="main"
                                                    size="small"
                                                    leftIcon={SendOutlinedIcon}
                                                    className="shadow-sm"
                                                    onClick={handleResend(sub.id)}
                                                >
                                                    Resend
                                                </Button>
                                            )}
                                        </div>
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

export default SuperAdmin_SubscriberAccounts;
