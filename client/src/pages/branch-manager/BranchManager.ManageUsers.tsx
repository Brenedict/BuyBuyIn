// General Imports
import { useState } from "react";
import { Outlet, useLoaderData } from "react-router";

// Components
import { PageHeader } from "../../components/PageHeader";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import Icon from "../../components/Icon";
import { ActionButtons, EditManageButtons } from "../../components/partials/TablePartials";

// Icons
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import PauseCircleOutlinedIcon from "@mui/icons-material/PauseCircleOutlined";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import AddIcon from "@mui/icons-material/Add";

// Hooks & Routes
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// API Services
import type { RegistrationUserEntry } from "@buybuyin/shared/schema/registration";
import { AccountStatusType } from "@buybuyin/shared/prisma/enums";

// SUB COMPONENTS

// StatCards
function StatCardsSection({ users }: { users: RegistrationUserEntry[] }) {
    const total = users.length;
    const active = users.filter((u) => u.accountStatus === "ACTIVE").length;
    const unverified = users.filter((u) => u.accountStatus === "UNVERIFIED").length;
    const deactivated = users.filter((u) => u.accountStatus === "DEACTIVATED").length;

    const StatCard = ({
        title,
        value,
        icon,
        iconColor,
    }: {
        title: string;
        value: number;
        icon: any;
        iconColor: any;
    }) => (
        <Card isGlass={false} className="min-w-0">
            <Card.Body className="flex items-center justify-between gap-4 py-4">
                <div className="flex min-w-0 items-center gap-4">
                    <Icon
                        icon={icon}
                        size="bigger"
                        variant={iconColor}
                        bg={{ variant: "off-white", type: "circle", padding: "small" }}
                    />
                    <div className="flex min-w-0 flex-col">
                        <Text size="description" variant="crimson" weight="medium">
                            {title}
                        </Text>
                        <Text size="large" variant="crimson" weight="bold">
                            {value}
                        </Text>
                    </div>
                </div>
                <Icon icon={ChevronRightIcon} size="medium" variant="slate-medium" className="shrink-0" />
            </Card.Body>
        </Card>
    );

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Users" value={total} icon={PersonOutlinedIcon} iconColor="crimson" />
            <StatCard title="Active Users" value={active} icon={HowToRegOutlinedIcon} iconColor="crimson" />
            <StatCard title="Unverified Users" value={unverified} icon={PauseCircleOutlinedIcon} iconColor="crimson" />
            <StatCard title="Deactivated Users" value={deactivated} icon={PersonOffOutlinedIcon} iconColor="crimson" />
        </div>
    );
}

// Controls
interface ControlsProps {
    searchQuery: string;
    setSearchQuery: (val: string) => void;
    setStatusFilter: (val: string) => void;
    uniqueStatuses: string[];
    onAddUser: () => void;
}

function ControlsSection({ searchQuery, setSearchQuery, setStatusFilter, uniqueStatuses, onAddUser }: ControlsProps) {
    return (
        <Card isGlass={false} className="overflow-visible! z-20 relative">
            <Card.Body className="flex flex-wrap items-center justify-between gap-6 overflow-visible!">
                <div className="flex-1 min-w-[300px]">
                    <SearchInput
                        placeholder="Search by name or email"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full!"
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-4">
                    <div className="w-48">
                        <SelectInput
                            name="statusFilter"
                            defaultValue="All Status"
                            className="py-1!"
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={{
                                "All Status": "All Status",
                                ...Object.fromEntries(uniqueStatuses.map((status) => [status, status] as const)),
                            }}
                        />
                    </div>

                    <Button
                        variant="main"
                        size="medium"
                        className="whitespace-nowrap"
                        onClick={onAddUser}
                        leftIcon={AddIcon}
                    >
                        Register User                    </Button>
                </div>
            </Card.Body>
        </Card>
    );
}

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

// Employee List
function EmployeeListSection({
    users,
    handleEdit,
    handleManage,
    handleResendVerification,
}: {
    users: RegistrationUserEntry[];
    handleEdit: (id: number) => () => void;
    handleManage: (id: number) => () => void;
    handleResendVerification: (id: number) => () => void;
}) {
    return (
        <Card isGlass={false}>
            <Card.Body>
                <Text weight="bold" size="big" variant="crimson">
                    Employee List
                </Text>
            </Card.Body>

            <Card.Body removePadding bordered={false}>
                <Table
                    pagination={{
                        maxItems: 5,
                        bgVariant: "cream-muted",
                        borderVariant: "brown",
                        borderedTop: true,
                        textSize: "description",
                        textVariant: "crimson",
                        textWeight: "medium",
                    }}
                    rounded={false}
                    bordered={false}
                >
                    <Table.Row borderedBottom>
                        <Table.Header text="Name" />
                        <Table.Header text="Email" />
                        <Table.Header text="Branch" />
                        <Table.Header text="Status" />
                        <Table.Header text="Actions" />
                    </Table.Row>

                    {users.map((user) => (
                        <Table.Row key={user.id} borderedBottom>
                            <Table.Data text={`${user.firstName} ${user.lastName}`} />
                            <Table.Data text={user.email} />
                            <Table.Data text={user.branch?.location ?? "—"} />
                            <Table.Data>
                                <div className="flex justify-center">
                                    <AccountStatusBadge status={user.accountStatus} />
                                </div>
                            </Table.Data>
                            <Table.Data>
                                <div className="flex items-center justify-center gap-2">
                                    <EditManageButtons
                                        id={user.id}
                                        handleEdit={(id) => handleEdit(Number(id))}
                                        handleManage={(id) => handleManage(Number(id))}
                                    />
                                    {canResendVerification(user) && (
                                        <ActionButtons
                                            id={user.id}
                                            actions={[
                                                {
                                                    text: "Resend Verification",
                                                    variant: "main",
                                                    leftIcon: SendOutlinedIcon,
                                                    handleClick: (id) => handleResendVerification(Number(id)),
                                                },
                                            ]}
                                        />
                                    )}
                                </div>
                            </Table.Data>
                        </Table.Row>
                    ))}
                </Table>
            </Card.Body>
        </Card>
    );
}

// MAIN COMPONENT
export default function BranchManager_ManageUsers() {
    const navigate = useNavigatePage();

    const cashiers = useLoaderData<RegistrationUserEntry[]>();

    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All Status");

    const handleAddUser = () => navigate(ROUTES.BRANCH_MANAGER.manageUsersAddCashier, true);
    const handleEditUser = (id: number) => () =>
        navigate(ROUTES.BRANCH_MANAGER.manageUsersEditCashier(String(id)), true);
    const handleManageUser = (id: number) => () =>
        navigate(ROUTES.BRANCH_MANAGER.manageUsersManageCashier(String(id)), true);
    const handleResendVerificationUser = (id: number) => () =>
        navigate(ROUTES.BRANCH_MANAGER.manageUsersResendCashier(String(id)), true);

    const uniqueStatuses = Array.from(new Set(cashiers.map((user) => user.accountStatus)));

    const filteredUsers = cashiers.filter((user) => {
        const searchLower = searchQuery.toLowerCase();
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        const matchesSearch = fullName.includes(searchLower) || user.email.toLowerCase().includes(searchLower);

        const matchesStatus = statusFilter === "All Status" ? true : user.accountStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <PageHeader
                    headerText="Manage Users"
                    descriptionText="Register users and manage roles and permissions."
                />

                <StatCardsSection users={cashiers} />

                <ControlsSection
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    setStatusFilter={setStatusFilter}
                    uniqueStatuses={uniqueStatuses}
                    onAddUser={handleAddUser}
                />

                <EmployeeListSection
                    users={filteredUsers}
                    handleEdit={handleEditUser}
                    handleManage={handleManageUser}
                    handleResendVerification={handleResendVerificationUser}
                />
            </Card.Body>

            <Outlet />
        </Card>
    );
}
