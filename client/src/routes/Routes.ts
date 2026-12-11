// BuyBuyIn Shared Imports
import type { RoleType } from "@buybuyin/shared/prisma/enums";

export const ROUTES = {
    AUTH: "/auth",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    FORBIDDEN: "/forbidden",

    VERIFY_ACCOUNT: "/verify-email",

    // ALL CASHIER ROUTES: Define all actions here for popup URL's

    //from romir 11-13-26: Popup actions in the POS page has been limited to the POS page only and it would not need global calls.
    //                     I could still add them for consistency but it would not change how it would work currently
    CASHIER: (() => {
        const base = "/cashier";
        return {
            root: `${base}/`,
            dashboard: `${base}/dashboard`,
            dashboardStartShift: `${base}/dashboard/start-shift`,
            transactions: `${base}/transactions`,
            transactionsView: `${base}/transactions/view`,
            transactionsEdit: (id?: string) => (id ? `${base}/transactions/${id}/edit` : `${base}/transactions/edit`),
            pointOfSale: `${base}/point-of-sale`,
            xRead: `${base}/x-read`,
            xReadEndShift: `${base}/x-read/end-shift`,
            xReadReport: `${base}/x-read/report`,
            xReadPrint: `${base}/x-read/print`,
            xReadTransactionView: (receiptNo?: string) => `${base}/x-read/transactions/${receiptNo}/view`,
        };
    })(),

    // ALL BRANCH MANAGER ROUTES: Define all actions here for popup URL's
    BRANCH_MANAGER: (() => {
        const base = "/branch-manager";
        return {
            root: `${base}/`,
            dashboard: `${base}/dashboard`,
            inventory: `${base}/inventory`,
            inventoryItemAdd: `${base}/inventory/item/add`,
            inventoryItemRestock: (id?: string) => `${base}/inventory/item/${id}/restock`,
            inventoryItemDelete: (id?: string) => `${base}/inventory/item/${id}/delete`,
            manageUsers: `${base}/manage-users`,
            manageUsersAddCashier: `${base}/manage-users/cashier/add`,
            manageUsersEditCashier: (id?: string) => `${base}/manage-users/cashier/${id}/edit`,
            manageUsersManageCashier: (id?: string) => `${base}/manage-users/cashier/${id}/manage`,
            manageUsersResendCashier: (id?: string) => `${base}/manage-users/cashier/${id}/resend`,
            manageUsersDeleteCashier: (id?: string) => `${base}/manage-users/cashier/${id}/delete`,
            branchOffers: `${base}/branch-offers`,
            branchOffersView: (id?: string) => `${base}/branch-offers/${id}/view`,
            transactions: `${base}/transactions`,
            dashboardTransactionView: (id?: string) =>
                id ? `${base}/dashboard/transactions/${id}/view` : `${base}/dashboard/transactions/view`,
            transactionsView: (id?: string) => (id ? `${base}/transactions/${id}/view` : `${base}/transactions/view`),
        };
    })(),

    // ALL HQ ADMIN ROUTES: Define all actions here for popup URL's
    HQ_ADMIN: (() => {
        const base = "/hq-admin";
        return {
            root: `${base}/`,
            dashboard: `${base}/dashboard`,
            catalogue: `${base}/catalogue`,
            catalogueProductAdd: `${base}/catalogue/product/add`,
            catalogueProductEdit: (id?: string) => `${base}/catalogue/product/${id}/edit`,
            catalogueProductDelete: (id?: string) => `${base}/catalogue/product/${id}/delete`,
            supplierAdd: `${base}/catalogue/supplier/add`,
            supplierEdit: (id?: string) => `${base}/catalogue/supplier/${id}/edit`,
            supplierDelete: (id?: string) => `${base}/catalogue/supplier/${id}/delete`,
            categoryAdd: `${base}/catalogue/category/add`,
            categoryEdit: (id?: string) => `${base}/catalogue/category/${id}/edit`,
            categoryDelete: (id?: string) => `${base}/catalogue/category/${id}/delete`,
            manageUsers: `${base}/manage-users`,
            manageUsersBranchAdd: `${base}/manage-users/branch/add`,
            manageUsersBranchEdit: (id?: string) => `${base}/manage-users/branch/edit/${id}`,
            manageUsersBranchDelete: (id?: string) => `${base}/manage-users/branch/delete/${id}`,
            manageUsersManagerAdd: `${base}/manage-users/manager/add`,
            manageUsersManagerEdit: (id?: string) => `${base}/manage-users/manager/${id}/edit`,
            manageUsersManagerManage: (id?: string) => `${base}/manage-users/manager/${id}/manage`,
            manageUsersManagerResend: (id?: string) => `${base}/manage-users/manager/${id}/resend`,
            manageUsersManagerDelete: (id?: string) => `${base}/manage-users/manager/${id}/delete`,
            subscriptions: `${base}/subscriptions`,
            subscriptionsManageBilling: `${base}/subscriptions/billing`,
            subscriptionsNewPaymentMethod: `${base}/subscriptions/billing/payment-method`,
            subscriptionsChangePlan: `${base}/subscriptions/billing/change-subscription`,
            subscriptionsBranchAdd: `${base}/subscriptions/branch/add`,
            subscriptionsFilterStatus: `${base}/subscriptions/filter-status`,
            branchOffers: `${base}/branch-offers`,
            branchOffersSave: `${base}/branch-offers/save`,
            branchOffersEdit: (id?: string) => `${base}/branch-offers/${id}/edit`,
            branchOffersEditSave: (id?: string) => `${base}/branch-offers/${id}/edit/save`,
            branchOffersDelete: (id?: string) => `${base}/branch-offers/${id}/delete`,
        };
    })(),

    // ALL SUPER ADMIN ROUTES: Define all actions here for popup URL's
    SUPER_ADMIN: (() => {
        const base = "/super-admin";
        return {
            root: `${base}/`,
            plans: `${base}/plans`,
            plansAdd: `${base}/plans/add`,
            plansEdit: (id?: string) => `${base}/plans/${id}/edit`,
            plansDelete: (id?: string) => `${base}/plans/${id}/delete`,
            businesses: `${base}/businesses`,
            businessesAdd: `${base}/businesses/add`,
            businessesEdit: (id?: string) => `${base}/businesses/${id}/edit`,
            businessesDelete: (id?: string) => `${base}/businesses/${id}/delete`,
            subscriptions: `${base}/subscriptions`,
            subscriptionsAdd: `${base}/subscriptions/add`,
            subscriptionsEdit: (id: string) => `${base}/subscriptions/${id}/edit`,
            subscriptionsManage: (id: string) => `${base}/subscriptions/${id}/manage`,
            subscriberAccounts: `${base}/subscriber-accounts`,
            subscriberAccountsAdd: `${base}/subscriber-accounts/add`,
            subscriberAccountsEdit: (id: string) => `${base}/subscriber-accounts/${id}/edit`,
            subscriberAccountsManage: (id: string) => `${base}/subscriber-accounts/${id}/manage`,
            subscriberAccountsDelete: (id: string) => `${base}/subscriber-accounts/${id}/delete`,
            subscriberAccountsResend: (id: string) => `${base}/subscriber-accounts/${id}/resend`,
        };
    })(),
} as const;

// Where a role lands when it hits "/" (or right after logging in).
// TODO: SUPERADMIN has no dashboard yet, so it lands on plans until one is added.
export const ROLE_HOME: Record<RoleType, string> = {
    CASHIER: ROUTES.CASHIER.dashboard,
    BRANCHMANAGER: ROUTES.BRANCH_MANAGER.dashboard,
    HQADMIN: ROUTES.HQ_ADMIN.dashboard,
    SUPERADMIN: ROUTES.SUPER_ADMIN.plans,
};

// Where a user gets sent when they open a page their role cannot access.
// The blocked path is carried along so the forbidden page can name it.
export const forbiddenPath = (from?: string): string =>
    from ? `${ROUTES.FORBIDDEN}?from=${encodeURIComponent(from)}` : ROUTES.FORBIDDEN;
