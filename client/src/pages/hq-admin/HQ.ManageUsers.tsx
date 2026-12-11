// General Imports
import { Outlet, useLoaderData } from "react-router";
import { useState } from "react";

// Components
import { PageHeader } from "../../components/PageHeader";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import SelectInput from "../../components/inputs/SelectInput";
import Icon from "../../components/Icon";
import { TableFilterBar } from "../../components/TableFilterBar";
import { ActionButtons, EditDeleteButtons, EditManageButtons } from "../../components/partials/TablePartials";

// Icons
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import AddIcon from "@mui/icons-material/Add";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// API Services
import type { ManageUsersPageData } from "../../api/registrationService";
import { AccountStatusType } from "@buybuyin/shared/prisma/enums";
import { formatBranchId, formatUserId } from "../../utils/formatId";

/* MAIN COMPONENT */
export default function HQAdmin_ManageUsers() {
    const navigate = useNavigatePage();

    const { branches, managers } = useLoaderData<ManageUsersPageData>();

    // Branch States
    const [branchSearch, setBranchSearch] = useState("");
    const [branchLocationFilter, setBranchLocationFilter] = useState("All Locations");
    const [branchLimitFilter, setBranchLimitFilter] = useState("All Limits");

    // Manager States
    const [managerSearch, setManagerSearch] = useState("");
    const [managerLocationFilter, setManagerLocationFilter] = useState("All Locations");

    // Options
    const uniqueLocations = Array.from(new Set(branches.map((b) => b.location)));
    const uniqueLimits = Array.from(new Set(branches.map((b) => b.accountLimit))).sort((a, b) => a - b);

    // Filter Logic
    const filteredBranches = branches.filter((branch) => {
        const matchesSearch = String(branch.id).toLowerCase().includes(branchSearch.toLowerCase());
        const matchesLocation =
            branchLocationFilter === "All Locations" ? true : branch.location === branchLocationFilter;
        const matchesLimit =
            branchLimitFilter === "All Limits" ? true : branch.accountLimit === Number(branchLimitFilter);
        return matchesSearch && matchesLocation && matchesLimit;
    });

    const filteredManagers = managers.filter((manager) => {
        const managerLocation = manager.branch?.location ?? "";
        const matchesSearch =
            manager.firstName.toLowerCase().includes(managerSearch.toLowerCase()) ||
            manager.lastName.toLowerCase().includes(managerSearch.toLowerCase()) ||
            String(manager.id).toLowerCase().includes(managerSearch.toLowerCase()) ||
            manager.email.toLowerCase().includes(managerSearch.toLowerCase());
        const matchesLocation =
            managerLocationFilter === "All Locations" ? true : managerLocation === managerLocationFilter;
        return matchesSearch && matchesLocation;
    });

    // Navigation Handlers
    const handleAddBranch = () => navigate(ROUTES.HQ_ADMIN.manageUsersBranchAdd, true);
    const handleEditBranch = (id: string) => () => navigate(ROUTES.HQ_ADMIN.manageUsersBranchEdit(id), true);
    const handleDeleteBranch = (id: string) => () => navigate(ROUTES.HQ_ADMIN.manageUsersBranchDelete(id), true);

    const handleAddManager = () => navigate(ROUTES.HQ_ADMIN.manageUsersManagerAdd, true);
    const handleEditManager = (id: string) => () => navigate(ROUTES.HQ_ADMIN.manageUsersManagerEdit(id), true);
    const handleManageManager = (id: string) => () => navigate(ROUTES.HQ_ADMIN.manageUsersManagerManage(id), true);
    const handleResendManager = (id: string | number) => () =>
        navigate(ROUTES.HQ_ADMIN.manageUsersManagerResend(String(id)), true);

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10">
                <PageHeader
                    headerText="Manage Branches & Accounts"
                    descriptionText="Oversee branch details and Branch Manager accounts."
                />

                <StatCardsSection branches={branches} managers={managers} />

                <BranchesSection
                    search={branchSearch}
                    onSearchChange={setBranchSearch}
                    locationFilter={branchLocationFilter}
                    onLocationChange={setBranchLocationFilter}
                    limitFilter={branchLimitFilter}
                    onLimitChange={setBranchLimitFilter}
                    uniqueLocations={uniqueLocations}
                    uniqueLimits={uniqueLimits}
                    filteredBranches={filteredBranches}
                    handleAdd={handleAddBranch}
                    handleEdit={handleEditBranch}
                    handleDelete={handleDeleteBranch}
                />

                <BranchManagersSection
                    search={managerSearch}
                    onSearchChange={setManagerSearch}
                    locationFilter={managerLocationFilter}
                    onLocationChange={setManagerLocationFilter}
                    uniqueLocations={uniqueLocations}
                    filteredManagers={filteredManagers}
                    handleAdd={handleAddManager}
                    handleEdit={handleEditManager}
                    handleManage={handleManageManager}
                    handleResendVerification={handleResendManager}
                />
            </Card.Body>

            <Outlet />
        </Card>
    );
}

function StatCardsSection({
    branches,
    managers,
}: {
    branches: ManageUsersPageData["branches"];
    managers: ManageUsersPageData["managers"];
}) {
    const totalBranches = branches.length;
    const totalManagers = managers.length;
    const totalAccountLimits = branches.reduce((sum, branch) => sum + branch.accountLimit, 0);
    const activeManagers = managers.filter((manager) => manager.accountStatus === AccountStatusType.ACTIVE).length;

    const StatCard = ({ title, value, icon, iconColor }: any) => (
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
                        <Text size="description" variant="slate-medium" weight="medium">
                            {title}
                        </Text>
                        <Text size="large" variant="black" weight="bold">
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
            <StatCard title="Total Branches" value={totalBranches} icon={StorefrontOutlinedIcon} iconColor="crimson" />
            <StatCard title="Total Managers" value={totalManagers} icon={PeopleAltOutlinedIcon} iconColor="crimson" />
            <StatCard title="Active Managers" value={activeManagers} icon={HowToRegOutlinedIcon} iconColor="crimson" />
            <StatCard
                title="Total Account Limits"
                value={totalAccountLimits}
                icon={AccountBalanceWalletOutlinedIcon}
                iconColor="crimson"
            />
        </div>
    );
}

// Returns true only when the account is unverified and its verification token has actually expired.
// Brand-new accounts (with a live token) and accounts without a token do not get a resend option.
const canResendVerification = (user: {
    accountStatus: string;
    resetToken: string | null;
    resetTokenExpiresAt: string | null;
}) => {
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

function BranchesSection({
    search,
    onSearchChange,
    locationFilter,
    onLocationChange,
    limitFilter,
    onLimitChange,
    uniqueLocations,
    uniqueLimits,
    filteredBranches,
    handleAdd,
    handleEdit,
    handleDelete,
}: any) {
    return (
        <Card isGlass={false} className="relative z-20 overflow-visible!">
            <Card.Body className="border-b border-brown/20 px-6 py-4">
                <Text weight="bold" size="big" variant="crimson">
                    Branches
                </Text>
            </Card.Body>

            <Card.Body className="overflow-visible! px-6 py-5">
                <TableFilterBar
                    isComplex={false}
                    searchValue={search}
                    onSearchChange={(e) => onSearchChange(e.target.value)}
                    searchPlaceholder="Search by Branch ID"
                    filters={
                        <>
                            <div className="w-48">
                                <SelectInput
                                    name="branchLocationFilter"
                                    defaultValue={locationFilter}
                                    className="py-1!"
                                    onChange={(e: any) => onLocationChange(e.target.value)}
                                    options={{
                                        "All Locations": "All Locations",
                                        ...Object.fromEntries(
                                            uniqueLocations.map((loc: string) => [loc, loc] as const)
                                        ),
                                    }}
                                />
                            </div>

                            <div className="w-48">
                                <SelectInput
                                    name="branchLimitFilter"
                                    defaultValue={limitFilter}
                                    className="py-1!"
                                    onChange={(e: any) => onLimitChange(e.target.value)}
                                    options={{
                                        "All Limits": "All Limits",
                                        ...Object.fromEntries(
                                            uniqueLimits.map(
                                                (limit: number) => [`${limit} Limits`, String(limit)] as const
                                            )
                                        ),
                                    }}
                                />
                            </div>
                        </>
                    }
                    actions={
                        <Button
                            variant="main"
                            size="medium"
                            className="whitespace-nowrap"
                            onClick={handleAdd}
                            leftIcon={AddIcon}
                        >
                            Add Branch
                        </Button>
                    }
                />
            </Card.Body>

            <Card.Body removePadding bordered={false}>
                <Table
                    pagination={{
                        maxItems: 3,
                        bgVariant: "cream-muted",
                        borderVariant: "brown",
                        borderedTop: true,
                        textSize: "description",
                        textVariant: "crimson",
                        textWeight: "medium",
                    }}
                    pageKey={"branches_page"}
                    bordered={false}
                    rounded={false}
                    shadow={false}
                    className="rounded-b-2xl"
                >
                    <Table.Row borderedBottom>
                        <Table.Header text="Branch ID" />
                        <Table.Header text="Location" />
                        <Table.Header text="Account Limit" />
                        <Table.Header text="Actions" />
                    </Table.Row>
                    {filteredBranches.map((branch: any) => (
                        <Table.Row key={branch.id} borderedBottom>
                            <Table.Data text={formatBranchId(branch.id)} />
                            <Table.Data text={branch.location} />
                            <Table.Data text={branch.accountLimit.toString()} />
                            <Table.Data>
                                <EditDeleteButtons id={branch.id} handleEdit={handleEdit} handleDelete={handleDelete} />
                            </Table.Data>
                        </Table.Row>
                    ))}
                </Table>
            </Card.Body>
        </Card>
    );
}

function BranchManagersSection({
    search,
    onSearchChange,
    locationFilter,
    onLocationChange,
    uniqueLocations,
    filteredManagers,
    handleAdd,
    handleEdit,
    handleManage,
    handleResendVerification,
}: any) {
    return (
        <Card isGlass={false} className="relative z-10 overflow-visible!">
            <Card.Body className="border-b border-brown/20 px-6 py-4">
                <Text weight="bold" size="big" variant="crimson">
                    Branch Managers
                </Text>
            </Card.Body>

            <Card.Body className="overflow-visible! px-6 py-5">
                <TableFilterBar
                    isComplex={false}
                    searchValue={search}
                    onSearchChange={(e) => onSearchChange(e.target.value)}
                    searchPlaceholder="Search Name, ID, or Email"
                    filters={
                        <div className="w-48">
                            <SelectInput
                                name="managerLocationFilter"
                                defaultValue={locationFilter}
                                className="py-1!"
                                onChange={(e: any) => onLocationChange(e.target.value)}
                                options={{
                                    "All Locations": "All Locations",
                                    ...Object.fromEntries(uniqueLocations.map((loc: string) => [loc, loc] as const)),
                                }}
                            />
                        </div>
                    }
                    actions={
                        <Button
                            variant="main"
                            size="medium"
                            className="whitespace-nowrap"
                            onClick={handleAdd}
                            leftIcon={AddIcon}
                        >
                            Register Manager
                        </Button>
                    }
                />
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
                    pageKey={"managers_page"}
                    bordered={false}
                    rounded={false}
                    shadow={false}
                    className="rounded-b-2xl"
                >
                    <Table.Row borderedBottom>
                        <Table.Header text="User ID" />
                        <Table.Header text="Location" />
                        <Table.Header text="First Name" />
                        <Table.Header text="Last Name" />
                        <Table.Header text="Email" />
                        <Table.Header text="Status" />
                        <Table.Header text="Actions" />
                    </Table.Row>
                    {filteredManagers.map((manager: any) => (
                        <Table.Row key={manager.id} borderedBottom>
                            <Table.Data text={formatUserId(manager.id)} />
                            <Table.Data text={manager.branch?.location ?? "—"} />
                            <Table.Data text={manager.firstName} />
                            <Table.Data text={manager.lastName} />
                            <Table.Data text={manager.email} />
                            <Table.Data>
                                <div className="flex justify-center">
                                    <AccountStatusBadge status={manager.accountStatus} />
                                </div>
                            </Table.Data>
                            <Table.Data>
                                <div className="flex items-center justify-center gap-2">
                                    <EditManageButtons
                                        id={manager.id}
                                        handleEdit={handleEdit}
                                        handleManage={handleManage}
                                    />
                                    {canResendVerification(manager) && (
                                        <ActionButtons
                                            id={manager.id}
                                            actions={[
                                                {
                                                    text: "Resend Verification",
                                                    variant: "main",
                                                    leftIcon: SendOutlinedIcon,
                                                    handleClick: (id) => handleResendVerification(String(id)),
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
