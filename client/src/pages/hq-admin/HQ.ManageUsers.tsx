// General Imports
import { Outlet, useLoaderData } from "react-router";
import { useState } from "react";

// Components
import { PageHeader } from "../../components/PageHeader";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import SearchInput from "../../components/inputs/SearchInput";
import SelectInput from "../../components/inputs/SelectInput";
import Icon from "../../components/Icon";

// Icons
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";

// Hooks
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";

// API Services
import type { ManageUsersPageData } from "../../api/registrationService";
import { AccountStatusType } from "@buybuyin/shared/prisma/enums";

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
    const activeManagers = managers.length;

    const StatCard = ({ title, value, icon, iconColor }: any) => (
        <Card isGlass={false} className="flex-1 min-w-[230px]">
            <Card.Body className="py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Icon
                        icon={icon}
                        size="bigger"
                        variant={iconColor}
                        bg={{ variant: "off-white", type: "circle", padding: "small" }}
                    />
                    <div className="flex flex-col">
                        <Text size="description" variant="slate-medium" weight="medium">
                            {title}
                        </Text>
                        <Text size="large" variant="black" weight="bold">
                            {value}
                        </Text>
                    </div>
                </div>
                <Icon icon={ChevronRightIcon} size="medium" variant="slate-medium" />
            </Card.Body>
        </Card>
    );

    return (
        <div className="flex flex-wrap gap-4 w-full">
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
const canResendVerification = (user: { accountStatus: string; resetToken: string | null; resetTokenExpiresAt: string | null }) => {
    if (user.accountStatus !== AccountStatusType.UNVERIFIED) return false;

    if (!user.resetToken || !user.resetTokenExpiresAt) return false;

    return new Date(user.resetTokenExpiresAt) < new Date();
};

function BranchesSection({
    search,
    onSearchChange,
    locationFilter,
    onLocationChange,
    uniqueLocations,
    filteredBranches,
    handleAdd,
    handleEdit,
    handleDelete,
}: any) {
    return (
        <Card isGlass={false} className="overflow-visible! z-20 relative">
            <Card.Body className="py-4 px-10 border-b border-slate-dark">
                <Text weight="bold" size="big" variant="crimson">
                    Branches
                </Text>
            </Card.Body>

            <Card.Body className="flex flex-wrap items-center justify-between gap-6 py-6 px-10 overflow-visible!">
                <div className="flex-1 min-w-[300px]">
                    <SearchInput
                        placeholder="Search by Branch ID"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full!"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <div className="w-48">
                        <SelectInput
                            name="branchLocationFilter"
                            defaultValue={locationFilter}
                            className="py-1!"
                            onChange={(e: any) => onLocationChange(e.target.value)}
                            options={{
                                "All Locations": "All Locations",
                                ...Object.fromEntries(uniqueLocations.map((loc: string) => [loc, loc] as const)),
                            }}
                        />
                    </div>
                    <Button variant="main" size="medium" className="whitespace-nowrap" onClick={handleAdd}>
                        + Add Branch
                    </Button>
                </div>
            </Card.Body>

            <Card.Body removePadding bordered={false}>
                <Table
                    pagination={{ maxItems: 3 }}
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
                    {filteredBranches.length > 0 ? (
                        filteredBranches.map((branch: any) => (
                            <Table.Row key={branch.id} borderedBottom>
                                <Table.Data text={String(branch.id)} />
                                <Table.Data text={branch.location} />
                                <Table.Data text={branch.accountLimit.toString()} />
                                <Table.Data>
                                    <div className="flex justify-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            className="rounded-3xl! px-4!"
                                            onClick={handleEdit(branch.id)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="main"
                                            size="small"
                                            className="rounded-3xl! px-4!"
                                            onClick={handleDelete(branch.id)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </Table.Data>
                            </Table.Row>
                        ))
                    ) : (
                        <div className="p-4 text-center text-slate-500">No branches found.</div>
                    )}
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
        <Card isGlass={false} className="overflow-visible! z-10 relative">
            <Card.Body className="py-4 px-10 border-b border-slate-dark">
                <Text weight="bold" size="big" variant="crimson">
                    Branch Managers
                </Text>
            </Card.Body>

            <Card.Body className="flex flex-wrap items-center justify-between gap-6 py-6 px-10 overflow-visible!">
                <div className="flex-1 min-w-[300px]">
                    <SearchInput
                        placeholder="Search Name, ID, or Email"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full!"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-4">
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
                    <Button variant="main" size="medium" className="whitespace-nowrap" onClick={handleAdd}>
                        + Register Manager
                    </Button>
                </div>
            </Card.Body>

            <Card.Body removePadding bordered={false}>
                <Table
                    pagination={{ maxItems: 5 }}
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
                    {filteredManagers.length > 0 ? (
                        filteredManagers.map((manager: any) => (
                            <Table.Row key={manager.id} borderedBottom>
                                <Table.Data text={String(manager.id)} />
                                <Table.Data text={manager.branch?.location ?? "—"} />
                                <Table.Data text={manager.firstName} />
                                <Table.Data text={manager.lastName} />
                                <Table.Data text={manager.email} />
                                <Table.Data text={manager.accountStatus} />
                                <Table.Data>
                                    <div className="flex justify-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            className="rounded-3xl! px-4!"
                                            onClick={handleEdit(manager.id)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            className="rounded-3xl! px-4!"
                                            onClick={handleManage(manager.id)}
                                        >
                                            Manage
                                        </Button>
                                        {canResendVerification(manager) && (
                                            <Button
                                                variant="main"
                                                size="small"
                                                leftIcon={SendOutlinedIcon}
                                                className="rounded-3xl! px-4!"
                                                onClick={handleResendVerification(manager.id)}
                                            >
                                                Resend Verification
                                            </Button>
                                        )}
                                    </div>
                                </Table.Data>
                            </Table.Row>
                        ))
                    ) : (
                        <div className="p-4 text-center text-slate-500">No managers found.</div>
                    )}
                </Table>
            </Card.Body>
        </Card>
    );
}
