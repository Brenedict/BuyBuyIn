/* eslint-disable react-refresh/only-export-components */
// General Imports
import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, type RouteObject } from "react-router";

// BuyBuyIn Shared Imports
import { RoleType } from "@buybuyin/shared/prisma/enums";

// Static Layout Page
import StaticLayout from "../pages/shared/StaticLayout";

// Static Access Checker before entering any page
import { AccessValidator } from "../pages/shared/AccessValidator";
import { RoleBoundary } from "../pages/shared/RoleBoundary";
import Forbidden from "../pages/shared/Forbidden";

// API Services
import { primaryAuthLoader, homeRedirectLoader } from "../api/authService";
import { getBranchManagerDashboard, getHqAdminDashboard } from "../api/dashboardService";
import {
    createProduct,
    deleteProduct,
    getCatalogueProduct,
    getProduct,
    getProductForm,
    updateProduct,
} from "../api/productService";
import { createSupplier, deleteSupplier, getCataloguePage, getSupplier, updateSupplier } from "../api/supplierService";
import { createCategory, deleteCategory, getCategory, updateCategory } from "../api/categoryService";
import {
    createBranchInventoryItem,
    deleteBranchInventoryItem,
    getBranchInventory,
    getBranchInventoryItem,
    getBranchInventoryOptions,
    restockBranchInventoryItem,
} from "../api/branchInventoryService";

import {
    createHQBranchWideOffer,
    deleteHQBranchWideOffer,
    getBranchWideOffer,
    getBranchWideOffersPage,
    getHQBranchWideOffer,
    getHQBranchWideOfferEditPage,
    getHQBranchWideOffersPage,
    updateBranchWideOfferStatus,
    updateHQBranchWideOffer,
} from "../api/branchWideOfferService";

import { getBranchManagerTransaction, getBranchManagerTransactions } from "../api/transactionService";

import {
    createBranchEntity,
    createBranchManagerAccount,
    createBusinessEntity,
    createCashierAccount,
    createUserHqAdmin,
    deleteBranch,
    deleteBusiness,
    deleteCashier,
    deleteManager,
    deleteSubscriber,
    getBranch,
    getBranches,
    getBusiness,
    getBusinesses,
    getCashier,
    getCashierForm,
    getCashiers,
    getManageUsersPage,
    getManager,
    getManagerDeleteContext,
    getManagerForm,
    getSubscriber,
    getSubscriberDeleteContext,
    getSubscriberForm,
    getSubscribers,
    manageAccountStatus,
    resendVerification,
    updateBranch,
    updateBusiness,
    updateCashier,
    updateManager,
    updateSubscriber,
} from "../api/registrationService";

import {
    changeHQSubscriptionPlan,
    createBranchFromSubscriptions,
    createPlan,
    deletePlan,
    getBusinessSubscription,
    getHQSubscriptionPage,
    getPlan,
    getPlansPage,
    getSubscriptionAddPage,
    getSubscriptionBusinesses,
    renewBusiness,
    saveHQPaymentMethod,
    setBusinessSubscriptionStatus,
    setHQAutoRenew,
    subscribeBusiness,
    updatePlan,
} from "../api/subscriptionService";

// Global Pages and Popups
import { globalPopups } from "./GlobalPopupRoutes";

// Predefined Routes
import { ROLE_HOME, ROUTES } from "./Routes";

const withSuspense = (node: ReactNode) => <Suspense fallback={null}>{node}</Suspense>;

// Branch Manager Pages (lazy-loaded)
const BranchManager_BranchWideOffers = lazy(() => import("../pages/branch-manager/BranchManager.BranchWideOffers"));
const BranchManager_Dashboard = lazy(() => import("../pages/branch-manager/BranchManager.Dashboard"));
const BranchManager_Inventory = lazy(() => import("../pages/branch-manager/BranchManager.Inventory"));
const BranchManager_ManageUsers = lazy(() => import("../pages/branch-manager/BranchManager.ManageUsers"));
const BranchManager_Transactions = lazy(() => import("../pages/branch-manager/BranchManager.Transactions"));

const InventoryItemRestockPopup = lazy(() =>
    import("../components/popups/branch-manager/InventoryPopups").then((m) => ({
        default: m.InventoryItemRestockPopup,
    }))
);
const InventoryItemDeletePopup = lazy(() =>
    import("../components/popups/branch-manager/InventoryPopups").then((m) => ({
        default: m.InventoryItemDeletePopup,
    }))
);
const InventoryItemAddPopup = lazy(() =>
    import("../components/popups/branch-manager/InventoryPopups").then((m) => ({ default: m.InventoryItemAddPopup }))
);
const BranchManagerTransactionPopup = lazy(() =>
    import("../components/popups/branch-manager/TransactionPopup").then((m) => ({
        default: m.BranchManagerTransactionPopup,
    }))
);
const CashierAddEditPopup = lazy(() =>
    import("../components/popups/branch-manager/CashierAccountsPopups").then((m) => ({
        default: m.CashierAddEditPopup,
    }))
);
const CashierDeletePopup = lazy(() =>
    import("../components/popups/branch-manager/CashierAccountsPopups").then((m) => ({
        default: m.CashierDeletePopup,
    }))
);
const ViewOfferPopup = lazy(() =>
    import("../components/popups/branch-manager/BranchOffersPopups").then((m) => ({ default: m.ViewOfferPopup }))
);

// Cashier Pages (lazy-loaded)
const Cashier_Dashboard = lazy(() => import("../pages/cashier/Cashier.Dashboard"));
const Cashier_PointOfSale = lazy(() => import("../pages/cashier/Cashier.PointOfSale"));
const Cashier_Transactions = lazy(() => import("../pages/cashier/Cashier.Transactions"));
const Cashier_XRead = lazy(() => import("../pages/cashier/Cashier.XRead"));

const QtyPopUp = lazy(() => import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.QtyPopUp })));
const DiscountPopUp = lazy(() =>
    import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.DiscountPopUp }))
);
const CashOutPopup = lazy(() =>
    import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.CashOutPopup }))
);
const CashPaymentPopup = lazy(() =>
    import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.CashPaymentPopup }))
);
const ECashPaymentPopup = lazy(() =>
    import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.ECashPaymentPopup }))
);
const CardPaymentPopup = lazy(() =>
    import("../components/popups/cashier/POSPopUps").then((m) => ({ default: m.CardPaymentPopup }))
);
const SearchItemPopup = lazy(() =>
    import("../components/popups/cashier/TransactionPopups").then((m) => ({ default: m.SearchItemPopup }))
);
const CheckPricePopup = lazy(() =>
    import("../components/popups/cashier/TransactionPopups").then((m) => ({ default: m.CheckPricePopup }))
);
const ResumeTransactionsPopup = lazy(() =>
    import("../components/popups/cashier/TransactionPopups").then((m) => ({ default: m.ResumeTransactionsPopup }))
);
const ReprintTransactionsPopup = lazy(() =>
    import("../components/popups/cashier/TransactionPopups").then((m) => ({ default: m.ReprintTransactionsPopup }))
);
const VoidCurrentSalePopup = lazy(() =>
    import("../components/popups/cashier/TransactionPopups").then((m) => ({ default: m.VoidCurrentSalePopup }))
);

const SalesSummaryViewPopup = lazy(() =>
    import("../components/popups/cashier/SalesSummaryPopups").then((m) => ({ default: m.SalesSummaryViewPopup }))
);
const StartShiftPopup = lazy(() =>
    import("../components/popups/cashier/ShiftPopups").then((m) => ({ default: m.StartShiftPopup }))
);
const EndShiftPopup = lazy(() =>
    import("../components/popups/cashier/ShiftPopups").then((m) => ({ default: m.EndShiftPopup }))
);
const XReadPrintPopup = lazy(() =>
    import("../components/popups/cashier/XReadPopups").then((m) => ({ default: m.XReadPrintPopup }))
);
const XReadReportPopup = lazy(() =>
    import("../components/popups/cashier/XReadPopups").then((m) => ({ default: m.XReadReportPopup }))
);
const XReadViewPopup = lazy(() =>
    import("../components/popups/cashier/XReadPopups").then((m) => ({ default: m.XReadViewPopup }))
);

// HQ Admin Pages and Popups (lazy-loaded)
const HQ_BranchWideOffers = lazy(() => import("../pages/hq-admin/HQ.BranchWideOffers"));
const HQ_Dashboard = lazy(() => import("../pages/hq-admin/HQ.Dashboard"));
const HQ_Catalogue = lazy(() => import("../pages/hq-admin/HQ.Catalogue"));
const HQ_ManageUsers = lazy(() => import("../pages/hq-admin/HQ.ManageUsers"));
const HQ_Subscriptions = lazy(() => import("../pages/hq-admin/HQ.Subscriptions"));

const BranchOfferDeletePopup = lazy(() =>
    import("../components/popups/hq-admin/BranchOffersPopups").then((m) => ({ default: m.BranchOfferDeletePopup }))
);
const BranchFormPopup = lazy(() =>
    import("../components/popups/hq-admin/BranchManagerAccountsPopups").then((m) => ({ default: m.BranchFormPopup }))
);
const DeleteBranchPopup = lazy(() =>
    import("../components/popups/hq-admin/BranchManagerAccountsPopups").then((m) => ({
        default: m.DeleteBranchPopup,
    }))
);
const BranchManagerFormPopup = lazy(() =>
    import("../components/popups/hq-admin/BranchManagerAccountsPopups").then((m) => ({
        default: m.BranchManagerFormPopup,
    }))
);
const ManagerDeletePopup = lazy(() =>
    import("../components/popups/hq-admin/BranchManagerAccountsPopups").then((m) => ({
        default: m.ManagerDeletePopup,
    }))
);
const ProductFormPopup = lazy(() =>
    import("../components/popups/hq-admin/CataloguePopups").then((m) => ({ default: m.ProductFormPopup }))
);
const ProductDeletePopup = lazy(() =>
    import("../components/popups/hq-admin/CataloguePopups").then((m) => ({ default: m.ProductDeletePopup }))
);
const ManageBillingPopup = lazy(() =>
    import("../components/popups/hq-admin/SubscriptionsPopups").then((m) => ({ default: m.ManageBillingPopup }))
);
const NewPaymentMethodPopup = lazy(() =>
    import("../components/popups/hq-admin/SubscriptionsPopups").then((m) => ({ default: m.NewPaymentMethodPopup }))
);
const ChangeSubscriptionPopup = lazy(() =>
    import("../components/popups/hq-admin/SubscriptionsPopups").then((m) => ({ default: m.ChangeSubscriptionPopup }))
);
const AddBranchPopup = lazy(() =>
    import("../components/popups/hq-admin/SubscriptionsPopups").then((m) => ({ default: m.AddBranchPopup }))
);
const FilterStatusPopup = lazy(() =>
    import("../components/popups/hq-admin/SubscriptionsPopups").then((m) => ({ default: m.FilterStatusPopup }))
);
const SupplierFormPopup = lazy(() =>
    import("../components/popups/hq-admin/SupplierPopups").then((m) => ({ default: m.SupplierFormPopup }))
);
const SupplierDeletePopup = lazy(() =>
    import("../components/popups/hq-admin/SupplierPopups").then((m) => ({ default: m.SupplierDeletePopup }))
);
const CategoryFormPopup = lazy(() =>
    import("../components/popups/hq-admin/CategoryPopups").then((m) => ({ default: m.CategoryFormPopup }))
);
const CategoryDeletePopup = lazy(() =>
    import("../components/popups/hq-admin/CategoryPopups").then((m) => ({ default: m.CategoryDeletePopup }))
);
const ManageAccountPopup = lazy(() =>
    import("../components/popups/shared/ManageAccountPopup").then((m) => ({ default: m.ManageAccountPopup }))
);
const ResendVerificationPopup = lazy(() =>
    import("../components/popups/shared/ResendVerificationPopup").then((m) => ({
        default: m.ResendVerificationPopup,
    }))
);

// Super Admin Pages and Popups (lazy-loaded)
const SuperAdmin_Plans = lazy(() => import("../pages/super-admin/SuperAdmin.Plans"));
const SuperAdmin_Businesses = lazy(() => import("../pages/super-admin/SuperAdmin.Businesses"));
const SuperAdmin_Subscriptions = lazy(() => import("../pages/super-admin/SuperAdmin.Subscriptions"));
const SuperAdmin_SubscriberAccounts = lazy(() => import("../pages/super-admin/SuperAdmin.SubscriberAccounts"));

const ManageSubscriptionPopup = lazy(() =>
    import("../components/popups/super-admin/SubscriptionsPopups").then((m) => ({
        default: m.ManageSubscriptionPopup,
    }))
);
const SubscriptionFormPopup = lazy(() =>
    import("../components/popups/super-admin/SubscriptionsPopups").then((m) => ({ default: m.SubscriptionFormPopup }))
);
const BusinessFormPopup = lazy(() =>
    import("../components/popups/super-admin/BusinessesPopups").then((m) => ({ default: m.BusinessFormPopup }))
);
const BusinessDeletePopup = lazy(() =>
    import("../components/popups/super-admin/BusinessesPopups").then((m) => ({ default: m.BusinessDeletePopup }))
);
const PlansAddEditPopup = lazy(() =>
    import("../components/popups/super-admin/PlansPopups").then((m) => ({ default: m.PlansAddEditPopup }))
);
const PlansDeletePopup = lazy(() =>
    import("../components/popups/super-admin/PlansPopups").then((m) => ({ default: m.PlansDeletePopup }))
);
const SubscriberAddEditPopup = lazy(() =>
    import("../components/popups/super-admin/SubscriberAccountsPopups").then((m) => ({
        default: m.SubscriberAddEditPopup,
    }))
);
const SubscriberDeletePopup = lazy(() =>
    import("../components/popups/super-admin/SubscriberAccountsPopups").then((m) => ({
        default: m.SubscriberDeletePopup,
    }))
);

export const protectedRoutes: RouteObject[] = [
    {
        id: "protected",
        path: "/",
        loader: primaryAuthLoader,
        element: <AccessValidator />,
        children: [
            {
                path: "",
                element: <StaticLayout />,
                children: [
                    // Index Route: "/" -> landing page of the user's own role
                    {
                        index: true,
                        loader: homeRedirectLoader,
                    },

                    // Shown when RoleBoundary rejects the user's role.
                    {
                        path: ROUTES.FORBIDDEN,
                        element: <Forbidden />,
                        children: [...globalPopups],
                    },

                    // ============= Branch Manager Routes: /branch-manager =============
                    {
                        element: <RoleBoundary />,
                        handle: { accessLevel: RoleType.BRANCHMANAGER },
                        children: [
                            // Adds redirect when users go to ":role/" (no specific page).
                            {
                                path: ROUTES.BRANCH_MANAGER.root,
                                element: <Navigate to={ROLE_HOME[RoleType.BRANCHMANAGER]} replace />,
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.dashboard,
                                element: withSuspense(<BranchManager_Dashboard />),
                                loader: getBranchManagerDashboard,
                                children: [
                                    {
                                        path: "transactions/:id/view",
                                        element: withSuspense(
                                            <BranchManagerTransactionPopup returnTo={ROUTES.BRANCH_MANAGER.dashboard} />
                                        ),
                                        loader: getBranchManagerTransaction,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.inventory,
                                element: withSuspense(<BranchManager_Inventory />),
                                loader: getBranchInventory,
                                children: [
                                    {
                                        path: "item/add",
                                        element: withSuspense(<InventoryItemAddPopup />),
                                        loader: getBranchInventoryOptions,
                                        action: createBranchInventoryItem,
                                    },
                                    {
                                        path: "item/:id/restock",
                                        element: withSuspense(<InventoryItemRestockPopup />),
                                        loader: getBranchInventoryItem,
                                        action: restockBranchInventoryItem,
                                    },
                                    {
                                        path: "item/:id/delete",
                                        element: withSuspense(<InventoryItemDeletePopup />),
                                        loader: getBranchInventoryItem,
                                        action: deleteBranchInventoryItem,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.manageUsers,
                                element: withSuspense(<BranchManager_ManageUsers />),
                                loader: getCashiers,
                                children: [
                                    {
                                        path: "cashier/add",
                                        element: withSuspense(<CashierAddEditPopup mode="add" />),
                                        loader: getBranches,
                                        action: createCashierAccount,
                                    },
                                    {
                                        path: "cashier/:id/edit",
                                        element: withSuspense(<CashierAddEditPopup mode="edit" />),
                                        loader: getCashierForm,
                                        action: updateCashier,
                                    },
                                    {
                                        path: "cashier/:id/manage",
                                        element: withSuspense(
                                            <ManageAccountPopup
                                                accountLabel="Cashier"
                                                returnTo={ROUTES.BRANCH_MANAGER.manageUsers}
                                                deleteTo={(id) => ROUTES.BRANCH_MANAGER.manageUsersDeleteCashier(id)}
                                            />
                                        ),
                                        loader: getCashier,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: "cashier/:id/delete",
                                        element: withSuspense(<CashierDeletePopup />),
                                        loader: getCashier,
                                        action: deleteCashier,
                                    },
                                    {
                                        path: "cashier/:id/resend",
                                        element: withSuspense(
                                            <ResendVerificationPopup returnTo={ROUTES.BRANCH_MANAGER.manageUsers} />
                                        ),
                                        loader: getCashier,
                                        action: resendVerification,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.branchOffers,
                                element: withSuspense(<BranchManager_BranchWideOffers />),
                                loader: getBranchWideOffersPage,
                                children: [
                                    {
                                        path: ":id/view",
                                        element: withSuspense(<ViewOfferPopup />),
                                        loader: getBranchWideOffer,
                                        action: updateBranchWideOfferStatus,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.transactions,
                                element: withSuspense(<BranchManager_Transactions />),
                                loader: getBranchManagerTransactions,
                                children: [
                                    {
                                        path: ":id/view",
                                        element: withSuspense(
                                            <BranchManagerTransactionPopup
                                                returnTo={ROUTES.BRANCH_MANAGER.transactions}
                                            />
                                        ),
                                        loader: getBranchManagerTransaction,
                                    },
                                    ...globalPopups,
                                ],
                            },
                        ],
                    },

                    // ============= Cashier Routes: /cashier =============
                    {
                        element: <RoleBoundary />,
                        handle: { accessLevel: RoleType.CASHIER },
                        children: [
                            {
                                path: ROUTES.CASHIER.root,
                                element: <Navigate to={ROLE_HOME[RoleType.CASHIER]} replace />,
                            },
                            {
                                path: ROUTES.CASHIER.dashboard,
                                element: withSuspense(<Cashier_Dashboard />),
                                children: [
                                    { path: "start-shift", element: withSuspense(<StartShiftPopup />) },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.transactions,
                                element: withSuspense(<Cashier_Transactions />),
                                children: [
                                    { path: "view", element: withSuspense(<SalesSummaryViewPopup />) },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.pointOfSale,
                                element: withSuspense(<Cashier_PointOfSale />),
                                children: [
                                    ...globalPopups,
                                    { path: "quantity", element: withSuspense(<QtyPopUp />) },
                                    { path: "item", element: withSuspense(<SearchItemPopup />) },
                                    { path: "search", element: withSuspense(<SearchItemPopup />) },
                                    { path: "discount", element: withSuspense(<DiscountPopUp />) },
                                    { path: "cashout", element: withSuspense(<CashOutPopup />) },
                                    { path: "checkprice", element: withSuspense(<CheckPricePopup />) },
                                    { path: "suspended", element: withSuspense(<ResumeTransactionsPopup />) },
                                    { path: "reprint", element: withSuspense(<ReprintTransactionsPopup />) },
                                    { path: "void", element: withSuspense(<VoidCurrentSalePopup />) },
                                    { path: "payment/cash", element: withSuspense(<CashPaymentPopup />) },
                                    { path: "payment/ecash", element: withSuspense(<ECashPaymentPopup />) },
                                    { path: "payment/card", element: withSuspense(<CardPaymentPopup />) },
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.xRead,
                                element: withSuspense(<Cashier_XRead />),
                                children: [
                                    { path: "end-shift", element: withSuspense(<EndShiftPopup />) },
                                    { path: "report", element: withSuspense(<XReadReportPopup />) },
                                    { path: "print", element: withSuspense(<XReadPrintPopup />) },
                                    { path: "transactions/:receiptNo/view", element: withSuspense(<XReadViewPopup />) },
                                    ...globalPopups,
                                ],
                            },
                        ],
                    },

                    // ============= HQ Admin Routes: /hq-admin =============
                    {
                        element: <RoleBoundary />,
                        handle: { accessLevel: RoleType.HQADMIN },
                        children: [
                            {
                                path: ROUTES.HQ_ADMIN.root,
                                element: <Navigate to={ROLE_HOME[RoleType.HQADMIN]} replace />,
                            },
                            {
                                path: ROUTES.HQ_ADMIN.dashboard,
                                element: withSuspense(<HQ_Dashboard />),
                                loader: getHqAdminDashboard,
                                children: [...globalPopups],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.catalogue,
                                element: withSuspense(<HQ_Catalogue />),
                                loader: getCataloguePage,
                                children: [
                                    {
                                        path: "product/add",
                                        element: withSuspense(<ProductFormPopup mode="add" />),
                                        loader: getProductForm,
                                        action: createProduct,
                                    },
                                    {
                                        path: "product/:id/edit",
                                        element: withSuspense(<ProductFormPopup mode="edit" />),
                                        loader: getCatalogueProduct,
                                        action: updateProduct,
                                    },
                                    {
                                        path: "product/:id/delete",
                                        element: withSuspense(<ProductDeletePopup />),
                                        loader: getProduct,
                                        action: deleteProduct,
                                    },
                                    {
                                        path: "supplier/add",
                                        element: withSuspense(<SupplierFormPopup mode="add" />),
                                        action: createSupplier,
                                    },
                                    {
                                        path: "supplier/:id/edit",
                                        element: withSuspense(<SupplierFormPopup mode="edit" />),
                                        loader: getSupplier,
                                        action: updateSupplier,
                                    },
                                    {
                                        path: "supplier/:id/delete",
                                        element: withSuspense(<SupplierDeletePopup />),
                                        loader: getSupplier,
                                        action: deleteSupplier,
                                    },
                                    {
                                        path: "category/add",
                                        element: withSuspense(<CategoryFormPopup mode="add" />),
                                        action: createCategory,
                                    },
                                    {
                                        path: "category/:id/edit",
                                        element: withSuspense(<CategoryFormPopup mode="edit" />),
                                        loader: getCategory,
                                        action: updateCategory,
                                    },
                                    {
                                        path: "category/:id/delete",
                                        element: withSuspense(<CategoryDeletePopup />),
                                        loader: getCategory,
                                        action: deleteCategory,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.manageUsers,
                                element: withSuspense(<HQ_ManageUsers />),
                                loader: getManageUsersPage,
                                children: [
                                    ...globalPopups,
                                    {
                                        path: "branch/add",
                                        element: withSuspense(<BranchFormPopup mode="add" />),
                                        action: createBranchEntity,
                                    },
                                    {
                                        path: "branch/edit/:id",
                                        element: withSuspense(<BranchFormPopup mode="edit" />),
                                        loader: getBranch,
                                        action: updateBranch,
                                    },
                                    {
                                        path: "branch/delete/:id",
                                        element: withSuspense(<DeleteBranchPopup />),
                                        loader: getBranch,
                                        action: deleteBranch,
                                    },
                                    {
                                        path: "manager/add",
                                        element: withSuspense(<BranchManagerFormPopup mode="add" />),
                                        loader: getBranches,
                                        action: createBranchManagerAccount,
                                    },
                                    {
                                        path: "manager/:id/edit",
                                        element: withSuspense(<BranchManagerFormPopup mode="edit" />),
                                        loader: getManagerForm,
                                        action: updateManager,
                                    },
                                    {
                                        path: "manager/:id/manage",
                                        element: withSuspense(
                                            <ManageAccountPopup
                                                accountLabel="Branch Manager"
                                                returnTo={ROUTES.HQ_ADMIN.manageUsers}
                                                deleteTo={(id) => ROUTES.HQ_ADMIN.manageUsersManagerDelete(id)}
                                            />
                                        ),
                                        loader: getManager,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: "manager/:id/delete",
                                        element: withSuspense(<ManagerDeletePopup />),
                                        loader: getManagerDeleteContext,
                                        action: deleteManager,
                                    },
                                    {
                                        path: "manager/:id/resend",
                                        element: withSuspense(
                                            <ResendVerificationPopup returnTo={ROUTES.HQ_ADMIN.manageUsers} />
                                        ),
                                        loader: getManager,
                                        action: resendVerification,
                                    },
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.subscriptions,
                                element: withSuspense(<HQ_Subscriptions />),
                                loader: getHQSubscriptionPage,
                                children: [
                                    {
                                        path: "billing",
                                        element: withSuspense(<ManageBillingPopup />),
                                        loader: getHQSubscriptionPage,
                                        action: setHQAutoRenew,
                                    },
                                    {
                                        path: "billing/payment-method",
                                        element: withSuspense(<NewPaymentMethodPopup />),
                                        loader: getHQSubscriptionPage,
                                        action: saveHQPaymentMethod,
                                    },
                                    {
                                        path: "billing/change-subscription",
                                        element: withSuspense(<ChangeSubscriptionPopup />),
                                        loader: getHQSubscriptionPage,
                                        action: changeHQSubscriptionPlan,
                                    },
                                    {
                                        path: "branch/add",
                                        element: withSuspense(<AddBranchPopup />),
                                        action: createBranchFromSubscriptions,
                                    },
                                    {
                                        path: "filter-status",
                                        element: withSuspense(<FilterStatusPopup />),
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.branchOffers,
                                element: withSuspense(<HQ_BranchWideOffers />),
                                loader: getHQBranchWideOffersPage,
                                children: [
                                    {
                                        path: "save",
                                        action: createHQBranchWideOffer,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: withSuspense(<BranchOfferDeletePopup />),
                                        loader: getHQBranchWideOffer,
                                        action: deleteHQBranchWideOffer,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.branchOffers + "/:id/edit",
                                element: withSuspense(<HQ_BranchWideOffers />),
                                loader: getHQBranchWideOfferEditPage,
                                children: [
                                    {
                                        path: "save",
                                        action: updateHQBranchWideOffer,
                                    },
                                    ...globalPopups,
                                ],
                            },
                        ],
                    },

                    // ============= Super Admin Routes: /super-admin =============
                    {
                        element: <RoleBoundary />,
                        handle: { accessLevel: RoleType.SUPERADMIN },
                        children: [
                            {
                                path: ROUTES.SUPER_ADMIN.root,
                                element: <Navigate to={ROLE_HOME[RoleType.SUPERADMIN]} replace />,
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.plans,
                                element: withSuspense(<SuperAdmin_Plans />),
                                loader: getPlansPage,
                                children: [
                                    {
                                        path: "add",
                                        element: withSuspense(<PlansAddEditPopup mode="add" />),
                                        action: createPlan,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: withSuspense(<PlansAddEditPopup mode="edit" />),
                                        loader: getPlan,
                                        action: updatePlan,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: withSuspense(<PlansDeletePopup />),
                                        loader: getPlan,
                                        action: deletePlan,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.businesses,
                                element: withSuspense(<SuperAdmin_Businesses />),
                                loader: getBusinesses,
                                children: [
                                    {
                                        path: "add",
                                        element: withSuspense(<BusinessFormPopup mode="add" />),
                                        action: createBusinessEntity,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: withSuspense(<BusinessFormPopup mode="edit" />),
                                        loader: getBusiness,
                                        action: updateBusiness,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: withSuspense(<BusinessDeletePopup />),
                                        loader: getBusiness,
                                        action: deleteBusiness,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.subscriptions,
                                element: withSuspense(<SuperAdmin_Subscriptions />),
                                loader: getSubscriptionBusinesses,
                                children: [
                                    {
                                        path: "add",
                                        element: withSuspense(<SubscriptionFormPopup mode="add" />),
                                        loader: getSubscriptionAddPage,
                                        action: subscribeBusiness,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: withSuspense(<SubscriptionFormPopup mode="edit" />),
                                        loader: getBusinessSubscription,
                                        action: renewBusiness,
                                    },
                                    {
                                        path: ":id/manage",
                                        element: withSuspense(<ManageSubscriptionPopup />),
                                        loader: getBusinessSubscription,
                                        action: setBusinessSubscriptionStatus,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.subscriberAccounts,
                                element: withSuspense(<SuperAdmin_SubscriberAccounts />),
                                loader: getSubscribers,
                                children: [
                                    {
                                        path: "add",
                                        element: withSuspense(<SubscriberAddEditPopup mode="add" />),
                                        loader: getBusinesses,
                                        action: createUserHqAdmin,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: withSuspense(<SubscriberAddEditPopup mode="edit" />),
                                        loader: getSubscriberForm,
                                        action: updateSubscriber,
                                    },
                                    {
                                        path: ":id/manage",
                                        element: withSuspense(
                                            <ManageAccountPopup
                                                accountLabel="Subscriber"
                                                returnTo={ROUTES.SUPER_ADMIN.subscriberAccounts}
                                                deleteTo={(id) => ROUTES.SUPER_ADMIN.subscriberAccountsDelete(id)}
                                            />
                                        ),
                                        loader: getSubscriber,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: withSuspense(<SubscriberDeletePopup />),
                                        loader: getSubscriberDeleteContext,
                                        action: deleteSubscriber,
                                    },
                                    {
                                        path: ":id/resend",
                                        element: withSuspense(
                                            <ResendVerificationPopup returnTo={ROUTES.SUPER_ADMIN.subscriberAccounts} />
                                        ),
                                        loader: getSubscriber,
                                        action: resendVerification,
                                    },
                                    ...globalPopups,
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    },
];
