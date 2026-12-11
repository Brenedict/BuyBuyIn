// General Imports
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router";

// BuyBuyIn Shared Imports
import type { RoleType } from "@buybuyin/shared/prisma/enums";

// Components
import Icon from "./Icon";
import { Text } from "./Text";

// Material UI Icons
import BuyBuyInIcon from "@mui/icons-material/LocalOffer";
import DashboardIcon from "@mui/icons-material/SpaceDashboard";
import InventoryIcon from "@mui/icons-material/Inventory";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import UsersIcon from "@mui/icons-material/Group";
import TransactionsIcon from "@mui/icons-material/ReceiptLong";
import SubscriptionsIcon from "@mui/icons-material/Subscriptions";
import BranchOfferIcon from "@mui/icons-material/AddBusiness";
import XReadIcon from "@mui/icons-material/Receipt";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import LogoutIcon from "@mui/icons-material/Logout";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import WifiOffIcon from "@mui/icons-material/WifiOff";
import SyncProblemIcon from "@mui/icons-material/SyncProblem";
import { BusinessCenter, ManageAccounts, NextPlanSharp } from "@mui/icons-material";

// Types / Utils
import { ROUTES } from "../routes/Routes";
import type { MaterialIcon } from "../types/common";
import useNavigatePage from "../hooks/useNavigatePage";
import { useOfflineStatus } from "../hooks/useOfflineStatus";
import { useGlobalContext } from "../pages/shared/AccessValidator";

interface NavItem {
    label: string;
    icon: MaterialIcon;
    path: string;
}

interface NavBarProps {
    role: RoleType;
}

const NavItems: Record<RoleType, NavItem[]> = {
    HQADMIN: [
        {
            label: "Dashboard",
            icon: DashboardIcon,
            path: ROUTES.HQ_ADMIN.dashboard,
        },
        {
            label: "Catalogue",
            icon: CategoryOutlinedIcon,
            path: ROUTES.HQ_ADMIN.catalogue,
        },
        {
            label: "Manage Branches",
            icon: StorefrontOutlinedIcon,
            path: ROUTES.HQ_ADMIN.manageUsers,
        },
        // TODO: Restore HQ Subscriptions nav item when ready.
        // {
        //     label: "Subscriptions",
        //     icon: SubscriptionsIcon,
        //     path: ROUTES.HQ_ADMIN.subscriptions,
        // },
        {
            label: "Branch Wide Offers",
            icon: BranchOfferIcon,
            path: ROUTES.HQ_ADMIN.branchOffers,
        },
    ],

    BRANCHMANAGER: [
        {
            label: "Dashboard",
            icon: DashboardIcon,
            path: ROUTES.BRANCH_MANAGER.dashboard,
        },
        {
            label: "Inventory",
            icon: InventoryIcon,
            path: ROUTES.BRANCH_MANAGER.inventory,
        },
        {
            label: "Manage Users",
            icon: UsersIcon,
            path: ROUTES.BRANCH_MANAGER.manageUsers,
        },
        {
            label: "Transactions",
            icon: TransactionsIcon,
            path: ROUTES.BRANCH_MANAGER.transactions,
        },
        {
            label: "Branch Wide Offers",
            icon: BranchOfferIcon,
            path: ROUTES.BRANCH_MANAGER.branchOffers,
        },
    ],

    CASHIER: [
        {
            label: "Dashboard",
            icon: DashboardIcon,
            path: ROUTES.CASHIER.dashboard,
        },
        {
            label: "Transactions",
            icon: TransactionsIcon,
            path: ROUTES.CASHIER.transactions,
        },
        {
            label: "X-Read",
            icon: XReadIcon,
            path: ROUTES.CASHIER.xRead,
        },
        {
            label: "Point of Sale",
            icon: PointOfSaleIcon,
            path: ROUTES.CASHIER.pointOfSale,
        },
    ],

    // TODO: Add superadmin stuff here from the nav PR feat/#58
    SUPERADMIN: [
        {
            label: "Plans",
            icon: NextPlanSharp,
            path: ROUTES.SUPER_ADMIN.plans,
        },
        {
            label: "Businesses",
            icon: BusinessCenter,
            path: ROUTES.SUPER_ADMIN.businesses,
        },
        {
            label: "Subscriptions",
            icon: SubscriptionsIcon,
            path: ROUTES.SUPER_ADMIN.subscriptions,
        },
        {
            label: "Subscriber Accounts",
            icon: ManageAccounts,
            path: ROUTES.SUPER_ADMIN.subscriberAccounts,
        },
    ],
};

const RoleLabels: Record<RoleType, string> = {
    HQADMIN: "HQ Admin",
    BRANCHMANAGER: "Branch Manager",
    CASHIER: "Cashier",
    SUPERADMIN: "Super Admin",
};

// MAIN COMPONENT
export function NavBar({ role }: NavBarProps) {
    const navigate = useNavigatePage();
    const location = useLocation();
    const { isOffline, pendingCount, lastSyncedAt } = useOfflineStatus();
    const [currentDateTime, setCurrentDateTime] = useState(new Date());

    const logoutPath = `${location.pathname.replace(/\/$/, "")}/logout`;

    useEffect(() => {
        const interval = setInterval(() => setCurrentDateTime(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = async () => {
        navigate(logoutPath, true);
    };

    return (
        <nav className="relative z-999 max-w-full duration-200 group ui-animate-fade-in">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center min-h-16 h-full w-full gap-3 p-2 md:px-3 lg:py-2 lg:px-4 card-glass-effect bg-slate-dark/95 hover:bg-slate-dark transition-colors duration-200">
                <BrandSection />
                <NavigationSection items={NavItems[role]} />
                <div className="flex flex-row items-center justify-end gap-3 min-w-0">
                    <OfflineStatusBadge isOffline={isOffline} pendingCount={pendingCount} lastSyncedAt={lastSyncedAt} />
                    <DateTimeDisplay currentDateTime={currentDateTime} />
                    <div className="hidden h-9 w-px shrink-0 bg-slate-light/40 lg:block" />
                    <UserProfileMenu roleLabel={RoleLabels[role]} />
                    <LogoutButton onLogout={handleLogout} />
                </div>
            </div>
        </nav>
    );
}

// SUB-COMPONENTS
// Logo and Branch Information
function BrandSection() {
    const { user } = useGlobalContext();
    const iconSize = "text-regular! lg:text-medium!! xl:text-big! 2xl:text-bigger!";

    return (
        <div className="flex flex-row items-center gap-3 shrink-0">
            <Icon icon={BuyBuyInIcon} variant="cream" size="bigger" iconClassName={iconSize} />
            <div className="h-9 w-px bg-slate-light/40" />
            {user?.role !== "SUPERADMIN" && (
                <div className="hidden flex-row items-center gap-2 rounded-full bg-slate-medium/70 px-4 py-2 whitespace-nowrap lg:flex">
                    <LocationOnIcon className="text-off-white! text-lg!" />
                    <div>
                        <Text variant="off-white" weight="bold" size="small">
                            {user?.businessName || "Unknown Business"}
                        </Text>

                        {user?.role !== "HQADMIN" && (
                            <Text variant="off-white" size="smaller">
                                {user?.branchName || "Unknown Branch"}
                            </Text>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// Role-Based Navigation Items
function NavigationSection({ items }: { items: NavItem[] }) {
    const iconSize = "text-regular! lg:text-medium!! xl:text-big! 2xl:text-bigger!";

    return (
        <div className="flex flex-row justify-center items-center min-w-0 gap-1 md:gap-2 lg:gap-3 xl:gap-4">
            {items.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    className="shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-slate-dark"
                >
                    {({ isActive }) => (
                        <div
                            className={`flex flex-col gap-1 justify-center items-center rounded-2xl px-2 py-2 lg:px-3 lg:py-2 transition-all duration-200 ${isActive ? "bg-crimson/70 shadow-sm" : "hover:bg-slate-medium/60 hover:-translate-y-px motion-reduce:hover:translate-y-0"}`}
                        >
                            <Icon icon={item.icon} variant="off-white" size="bigger" iconClassName={iconSize} />
                            <Text
                                className="hidden! text-[10px]! text-center whitespace-nowrap sm:flex!"
                                variant="off-white"
                                weight="bold"
                                size="smaller"
                            >
                                {item.label}
                            </Text>
                        </div>
                    )}
                </NavLink>
            ))}
        </div>
    );
}

function OfflineStatusBadge({
    isOffline,
    pendingCount,
    lastSyncedAt,
}: {
    isOffline: boolean;
    pendingCount: number;
    lastSyncedAt: string | null;
}) {
    if (!isOffline && pendingCount <= 0) return null;

    const lastSyncedLabel = lastSyncedAt
        ? new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
          }).format(new Date(lastSyncedAt))
        : null;

    if (isOffline) {
        return (
            <div
                className="flex items-center gap-1.5 rounded-full border border-crimson/60 bg-crimson/20 px-2.5 py-1 shrink-0"
                title={
                    lastSyncedLabel
                        ? `Offline. Last synced: ${lastSyncedLabel}`
                        : "Offline. Some actions may be unavailable."
                }
                aria-label="Offline"
            >
                <WifiOffIcon className="text-off-white! text-base!" />
                <Text variant="off-white" weight="bold" size="small" className="whitespace-nowrap">
                    Offline
                </Text>
            </div>
        );
    }

    return (
        <div
            className="flex items-center gap-1.5 rounded-full border border-cream/40 bg-slate-medium/70 px-2.5 py-1 shrink-0"
            title={lastSyncedLabel ? `Pending changes. Last synced: ${lastSyncedLabel}` : "Pending changes to sync."}
            aria-label={`Pending sync: ${pendingCount}`}
        >
            <SyncProblemIcon className="text-cream! text-base!" />
            <Text variant="off-white" weight="medium" size="small" className="whitespace-nowrap">
                Pending sync ({pendingCount})
            </Text>
        </div>
    );
}

// Date and Time
function DateTimeDisplay({ currentDateTime }: { currentDateTime: Date }) {
    const formattedDate = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(currentDateTime);

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(currentDateTime);

    return (
        <div className="hidden shrink-0 items-center lg:flex lg:flex-row">
            <Text variant="off-white" weight="medium" size="small" className="whitespace-nowrap">
                {formattedDate} · {formattedTime}
            </Text>
        </div>
    );
}

// User Profile Display
function UserProfileMenu({ roleLabel }: { roleLabel: string }) {
    const { user } = useGlobalContext();

    const firstName = user?.firstName ?? "";
    const lastName = user?.lastName ?? "";
    const fullName = `${firstName} ${lastName}`.trim() || "User";
    const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "U";

    return (
        <div className="flex flex-row items-center shrink-0 gap-2 p-1">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-crimson text-off-white font-bold text-sm shrink-0">
                {initials}
            </div>
            <div className="hidden min-w-0 flex-col items-start lg:flex">
                <Text variant="off-white" weight="bold" size="small" className="whitespace-nowrap">
                    {fullName}
                </Text>
                <Text variant="off-white" weight="regular" size="small" className="whitespace-nowrap">
                    {roleLabel}
                </Text>
            </div>
        </div>
    );
}

// Standalone Logout Button
function LogoutButton({ onLogout }: { onLogout: () => void }) {
    const iconSize = "text-regular! lg:text-medium!! xl:text-big! 2xl:text-bigger!";

    return (
        <button
            type="button"
            className="group relative hover:cursor-pointer flex flex-col justify-center items-center shrink-0 rounded-xl p-2 transition-colors duration-150 hover:bg-slate-medium/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-slate-dark"
            onClick={onLogout}
            aria-label="Logout"
            title="Logout"
        >
            <Icon icon={LogoutIcon} variant="crimson" size="bigger" iconClassName={iconSize} />
        </button>
    );
}
