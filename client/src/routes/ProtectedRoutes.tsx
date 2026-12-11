// General Imports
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
import { createShouldRevalidate } from "./shouldRevalidate";

// Cashier Pages and Popups (static for offline dev reliability)
import Cashier_Dashboard from "../pages/cashier/Cashier.Dashboard";
import Cashier_PointOfSale from "../pages/cashier/Cashier.PointOfSale";
import Cashier_Transactions from "../pages/cashier/Cashier.Transactions";
import Cashier_XRead from "../pages/cashier/Cashier.XRead";

import {
    CardPaymentPopup,
    CashOutPopup,
    CashPaymentPopup,
    DiscountPopUp,
    ECashPaymentPopup,
    OverallOfferPopUp,
    QtyPopUp,
} from "../components/popups/cashier/POSPopUps";
import {
    CheckPricePopup,
    ReprintTransactionsPopup,
    ResumeTransactionsPopup,
    SearchItemPopup,
    VoidCurrentSalePopup,
} from "../components/popups/cashier/TransactionPopups";
import { SalesSummaryViewPopup } from "../components/popups/cashier/SalesSummaryPopups";
import { EndShiftPopup, StartShiftPopup } from "../components/popups/cashier/ShiftPopups";
import { XReadPrintPopup, XReadReportPopup, XReadViewPopup } from "../components/popups/cashier/XReadPopups";

// Branch Manager Pages
import BranchManager_BranchWideOffers from "../pages/branch-manager/BranchManager.BranchWideOffers";
import BranchManager_Dashboard from "../pages/branch-manager/BranchManager.Dashboard";
import BranchManager_Inventory from "../pages/branch-manager/BranchManager.Inventory";
import BranchManager_ManageUsers from "../pages/branch-manager/BranchManager.ManageUsers";
import BranchManager_Transactions from "../pages/branch-manager/BranchManager.Transactions";

import {
    InventoryItemAddPopup,
    InventoryItemDeletePopup,
    InventoryItemRestockPopup,
} from "../components/popups/branch-manager/InventoryPopups";
import { BranchManagerTransactionPopup } from "../components/popups/branch-manager/TransactionPopup";
import {
    CashierAddEditPopup,
    CashierDeletePopup,
} from "../components/popups/branch-manager/CashierAccountsPopups";
import { ViewOfferPopup } from "../components/popups/branch-manager/BranchOffersPopups";

// HQ Admin Pages and Popups
import HQ_BranchWideOffers from "../pages/hq-admin/HQ.BranchWideOffers";
import HQ_Dashboard from "../pages/hq-admin/HQ.Dashboard";
import HQ_Catalogue from "../pages/hq-admin/HQ.Catalogue";
import HQ_ManageUsers from "../pages/hq-admin/HQ.ManageUsers";
import HQ_Subscriptions from "../pages/hq-admin/HQ.Subscriptions";

import { BranchOfferDeletePopup } from "../components/popups/hq-admin/BranchOffersPopups";
import {
    BranchFormPopup,
    BranchManagerFormPopup,
    DeleteBranchPopup,
    ManagerDeletePopup,
} from "../components/popups/hq-admin/BranchManagerAccountsPopups";
import { ProductDeletePopup, ProductFormPopup } from "../components/popups/hq-admin/CataloguePopups";
import {
    AddBranchPopup,
    ChangeSubscriptionPopup,
    FilterStatusPopup,
    ManageBillingPopup,
    NewPaymentMethodPopup,
} from "../components/popups/hq-admin/SubscriptionsPopups";
import { SupplierDeletePopup, SupplierFormPopup } from "../components/popups/hq-admin/SupplierPopups";
import { CategoryDeletePopup, CategoryFormPopup } from "../components/popups/hq-admin/CategoryPopups";
import { ManageAccountPopup } from "../components/popups/shared/ManageAccountPopup";
import { ResendVerificationPopup } from "../components/popups/shared/ResendVerificationPopup";

// Super Admin Pages and Popups
import SuperAdmin_Plans from "../pages/super-admin/SuperAdmin.Plans";
import SuperAdmin_Businesses from "../pages/super-admin/SuperAdmin.Businesses";
import SuperAdmin_Subscriptions from "../pages/super-admin/SuperAdmin.Subscriptions";
import SuperAdmin_SubscriberAccounts from "../pages/super-admin/SuperAdmin.SubscriberAccounts";

import {
    ManageSubscriptionPopup,
    SubscriptionFormPopup,
} from "../components/popups/super-admin/SubscriptionsPopups";
import { BusinessDeletePopup, BusinessFormPopup } from "../components/popups/super-admin/BusinessesPopups";
import { PlansAddEditPopup, PlansDeletePopup } from "../components/popups/super-admin/PlansPopups";
import {
    SubscriberAddEditPopup,
    SubscriberDeletePopup,
} from "../components/popups/super-admin/SubscriberAccountsPopups";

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
                                element: <BranchManager_Dashboard />,
                                loader: getBranchManagerDashboard,
                                shouldRevalidate: createShouldRevalidate(["timeframe"]),
                                children: [
                                    {
                                        path: "transactions/:id/view",
                                        element: (
                                            <BranchManagerTransactionPopup returnTo={ROUTES.BRANCH_MANAGER.dashboard} />
                                        ),
                                        loader: getBranchManagerTransaction,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.inventory,
                                element: <BranchManager_Inventory />,
                                loader: getBranchInventory,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "item/add",
                                        element: <InventoryItemAddPopup />,
                                        loader: getBranchInventoryOptions,
                                        action: createBranchInventoryItem,
                                    },
                                    {
                                        path: "item/:id/restock",
                                        element: <InventoryItemRestockPopup />,
                                        loader: getBranchInventoryItem,
                                        action: restockBranchInventoryItem,
                                    },
                                    {
                                        path: "item/:id/delete",
                                        element: <InventoryItemDeletePopup />,
                                        loader: getBranchInventoryItem,
                                        action: deleteBranchInventoryItem,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.manageUsers,
                                element: <BranchManager_ManageUsers />,
                                loader: getCashiers,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "cashier/add",
                                        element: <CashierAddEditPopup mode="add" />,
                                        loader: getBranches,
                                        action: createCashierAccount,
                                    },
                                    {
                                        path: "cashier/:id/edit",
                                        element: <CashierAddEditPopup mode="edit" />,
                                        loader: getCashierForm,
                                        action: updateCashier,
                                    },
                                    {
                                        path: "cashier/:id/manage",
                                        element: 
                                            <ManageAccountPopup
                                                accountLabel="Cashier"
                                                returnTo={ROUTES.BRANCH_MANAGER.manageUsers}
                                                deleteTo={(id) => ROUTES.BRANCH_MANAGER.manageUsersDeleteCashier(id)}
                                            />
                                        ,
                                        loader: getCashier,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: "cashier/:id/delete",
                                        element: <CashierDeletePopup />,
                                        loader: getCashier,
                                        action: deleteCashier,
                                    },
                                    {
                                        path: "cashier/:id/resend",
                                        element: 
                                            <ResendVerificationPopup returnTo={ROUTES.BRANCH_MANAGER.manageUsers} />
                                        ,
                                        loader: getCashier,
                                        action: resendVerification,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.branchOffers,
                                element: <BranchManager_BranchWideOffers />,
                                loader: getBranchWideOffersPage,
                                shouldRevalidate: createShouldRevalidate(["search", "page"]),
                                children: [
                                    {
                                        path: ":id/view",
                                        element: <ViewOfferPopup />,
                                        loader: getBranchWideOffer,
                                        action: updateBranchWideOfferStatus,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.BRANCH_MANAGER.transactions,
                                element: <BranchManager_Transactions />,
                                loader: getBranchManagerTransactions,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: ":id/view",
                                        element: (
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
                                element: <Cashier_Dashboard />,
                                children: [
                                    { path: "start-shift", element: <StartShiftPopup /> },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.transactions,
                                element: <Cashier_Transactions />,
                                children: [
                                    { path: "view", element: <SalesSummaryViewPopup /> },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.pointOfSale,
                                element: <Cashier_PointOfSale />,
                                children: [
                                    ...globalPopups,
                                    { path: "quantity", element: <QtyPopUp /> },
                                    { path: "item", element: <SearchItemPopup /> },
                                    { path: "search", element: <SearchItemPopup /> },
                                    { path: "discount", element: <DiscountPopUp /> },
                                    { path: "overall", element: <OverallOfferPopUp /> },
                                    { path: "cashout", element: <CashOutPopup /> },
                                    { path: "checkprice", element: <CheckPricePopup /> },
                                    { path: "suspended", element: <ResumeTransactionsPopup /> },
                                    { path: "reprint", element: <ReprintTransactionsPopup /> },
                                    { path: "void", element: <VoidCurrentSalePopup /> },
                                    { path: "payment/cash", element: <CashPaymentPopup /> },
                                    { path: "payment/ecash", element: <ECashPaymentPopup /> },
                                    { path: "payment/card", element: <CardPaymentPopup /> },
                                ],
                            },
                            {
                                path: ROUTES.CASHIER.xRead,
                                element: <Cashier_XRead />,
                                children: [
                                    { path: "end-shift", element: <EndShiftPopup /> },
                                    { path: "report", element: <XReadReportPopup /> },
                                    { path: "print", element: <XReadPrintPopup /> },
                                    { path: "transactions/:receiptNo/view", element: <XReadViewPopup /> },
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
                                element: <HQ_Dashboard />,
                                loader: getHqAdminDashboard,
                                shouldRevalidate: createShouldRevalidate(["timeframe"]),
                                children: [...globalPopups],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.catalogue,
                                element: <HQ_Catalogue />,
                                loader: getCataloguePage,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "product/add",
                                        element: <ProductFormPopup mode="add" />,
                                        loader: getProductForm,
                                        action: createProduct,
                                    },
                                    {
                                        path: "product/:id/edit",
                                        element: <ProductFormPopup mode="edit" />,
                                        loader: getCatalogueProduct,
                                        action: updateProduct,
                                    },
                                    {
                                        path: "product/:id/delete",
                                        element: <ProductDeletePopup />,
                                        loader: getProduct,
                                        action: deleteProduct,
                                    },
                                    {
                                        path: "supplier/add",
                                        element: <SupplierFormPopup mode="add" />,
                                        action: createSupplier,
                                    },
                                    {
                                        path: "supplier/:id/edit",
                                        element: <SupplierFormPopup mode="edit" />,
                                        loader: getSupplier,
                                        action: updateSupplier,
                                    },
                                    {
                                        path: "supplier/:id/delete",
                                        element: <SupplierDeletePopup />,
                                        loader: getSupplier,
                                        action: deleteSupplier,
                                    },
                                    {
                                        path: "category/add",
                                        element: <CategoryFormPopup mode="add" />,
                                        action: createCategory,
                                    },
                                    {
                                        path: "category/:id/edit",
                                        element: <CategoryFormPopup mode="edit" />,
                                        loader: getCategory,
                                        action: updateCategory,
                                    },
                                    {
                                        path: "category/:id/delete",
                                        element: <CategoryDeletePopup />,
                                        loader: getCategory,
                                        action: deleteCategory,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.manageUsers,
                                element: <HQ_ManageUsers />,
                                loader: getManageUsersPage,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    ...globalPopups,
                                    {
                                        path: "branch/add",
                                        element: <BranchFormPopup mode="add" />,
                                        action: createBranchEntity,
                                    },
                                    {
                                        path: "branch/edit/:id",
                                        element: <BranchFormPopup mode="edit" />,
                                        loader: getBranch,
                                        action: updateBranch,
                                    },
                                    {
                                        path: "branch/delete/:id",
                                        element: <DeleteBranchPopup />,
                                        loader: getBranch,
                                        action: deleteBranch,
                                    },
                                    {
                                        path: "manager/add",
                                        element: <BranchManagerFormPopup mode="add" />,
                                        loader: getBranches,
                                        action: createBranchManagerAccount,
                                    },
                                    {
                                        path: "manager/:id/edit",
                                        element: <BranchManagerFormPopup mode="edit" />,
                                        loader: getManagerForm,
                                        action: updateManager,
                                    },
                                    {
                                        path: "manager/:id/manage",
                                        element: 
                                            <ManageAccountPopup
                                                accountLabel="Branch Manager"
                                                returnTo={ROUTES.HQ_ADMIN.manageUsers}
                                                deleteTo={(id) => ROUTES.HQ_ADMIN.manageUsersManagerDelete(id)}
                                            />
                                        ,
                                        loader: getManager,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: "manager/:id/delete",
                                        element: <ManagerDeletePopup />,
                                        loader: getManagerDeleteContext,
                                        action: deleteManager,
                                    },
                                    {
                                        path: "manager/:id/resend",
                                        element: 
                                            <ResendVerificationPopup returnTo={ROUTES.HQ_ADMIN.manageUsers} />
                                        ,
                                        loader: getManager,
                                        action: resendVerification,
                                    },
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.subscriptions,
                                element: <HQ_Subscriptions />,
                                loader: getHQSubscriptionPage,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "billing",
                                        element: <ManageBillingPopup />,
                                        loader: getHQSubscriptionPage,
                                        action: setHQAutoRenew,
                                    },
                                    {
                                        path: "billing/payment-method",
                                        element: <NewPaymentMethodPopup />,
                                        loader: getHQSubscriptionPage,
                                        action: saveHQPaymentMethod,
                                    },
                                    {
                                        path: "billing/change-subscription",
                                        element: <ChangeSubscriptionPopup />,
                                        loader: getHQSubscriptionPage,
                                        action: changeHQSubscriptionPlan,
                                    },
                                    {
                                        path: "branch/add",
                                        element: <AddBranchPopup />,
                                        action: createBranchFromSubscriptions,
                                    },
                                    {
                                        path: "filter-status",
                                        element: <FilterStatusPopup />,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.branchOffers,
                                element: <HQ_BranchWideOffers />,
                                loader: getHQBranchWideOffersPage,
                                shouldRevalidate: createShouldRevalidate(["search"]),
                                children: [
                                    {
                                        path: "save",
                                        action: createHQBranchWideOffer,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: <BranchOfferDeletePopup />,
                                        loader: getHQBranchWideOffer,
                                        action: deleteHQBranchWideOffer,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.HQ_ADMIN.branchOffers + "/:id/edit",
                                element: <HQ_BranchWideOffers />,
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
                                element: <SuperAdmin_Plans />,
                                loader: getPlansPage,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "add",
                                        element: <PlansAddEditPopup mode="add" />,
                                        action: createPlan,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: <PlansAddEditPopup mode="edit" />,
                                        loader: getPlan,
                                        action: updatePlan,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: <PlansDeletePopup />,
                                        loader: getPlan,
                                        action: deletePlan,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.businesses,
                                element: <SuperAdmin_Businesses />,
                                loader: getBusinesses,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "add",
                                        element: <BusinessFormPopup mode="add" />,
                                        action: createBusinessEntity,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: <BusinessFormPopup mode="edit" />,
                                        loader: getBusiness,
                                        action: updateBusiness,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: <BusinessDeletePopup />,
                                        loader: getBusiness,
                                        action: deleteBusiness,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.subscriptions,
                                element: <SuperAdmin_Subscriptions />,
                                loader: getSubscriptionBusinesses,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "add",
                                        element: <SubscriptionFormPopup mode="add" />,
                                        loader: getSubscriptionAddPage,
                                        action: subscribeBusiness,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: <SubscriptionFormPopup mode="edit" />,
                                        loader: getBusinessSubscription,
                                        action: renewBusiness,
                                    },
                                    {
                                        path: ":id/manage",
                                        element: <ManageSubscriptionPopup />,
                                        loader: getBusinessSubscription,
                                        action: setBusinessSubscriptionStatus,
                                    },
                                    ...globalPopups,
                                ],
                            },
                            {
                                path: ROUTES.SUPER_ADMIN.subscriberAccounts,
                                element: <SuperAdmin_SubscriberAccounts />,
                                loader: getSubscribers,
                                shouldRevalidate: createShouldRevalidate([]),
                                children: [
                                    {
                                        path: "add",
                                        element: <SubscriberAddEditPopup mode="add" />,
                                        loader: getBusinesses,
                                        action: createUserHqAdmin,
                                    },
                                    {
                                        path: ":id/edit",
                                        element: <SubscriberAddEditPopup mode="edit" />,
                                        loader: getSubscriberForm,
                                        action: updateSubscriber,
                                    },
                                    {
                                        path: ":id/manage",
                                        element: 
                                            <ManageAccountPopup
                                                accountLabel="Subscriber"
                                                returnTo={ROUTES.SUPER_ADMIN.subscriberAccounts}
                                                deleteTo={(id) => ROUTES.SUPER_ADMIN.subscriberAccountsDelete(id)}
                                            />
                                        ,
                                        loader: getSubscriber,
                                        action: manageAccountStatus,
                                    },
                                    {
                                        path: ":id/delete",
                                        element: <SubscriberDeletePopup />,
                                        loader: getSubscriberDeleteContext,
                                        action: deleteSubscriber,
                                    },
                                    {
                                        path: ":id/resend",
                                        element: 
                                            <ResendVerificationPopup returnTo={ROUTES.SUPER_ADMIN.subscriberAccounts} />
                                        ,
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
