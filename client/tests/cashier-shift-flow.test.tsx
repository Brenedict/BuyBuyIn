// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, Outlet, redirect, RouterProvider } from "react-router";
import userEvent from "@testing-library/user-event";
import Cashier_Dashboard from "../src/pages/cashier/Cashier.Dashboard";
import Cashier_XRead from "../src/pages/cashier/Cashier.XRead";
import { EndShiftPopup } from "../src/components/popups/cashier/ShiftPopups";
import { ROUTES } from "../src/routes/Routes";
import { markCashierOpeningCountPending } from "../src/utils/cashierShiftSession";
import InMemoryStore from "../src/api/inMemoryStore";

// The dashboard/X-Read pages now load real transactions; return one completed
// transaction for the logged-in cashier (id 1) instead of mock table data.
vi.mock("../src/api/transactionService", () => ({
    getCashierTransactions: vi.fn(async () => ({
        transactions: [
            {
                id: 42,
                totalPrice: 50,
                dateofTransaction: new Date().toISOString(),
                paymentMethod: "CASH",
                status: "COMPLETE",
                discount: 0,
                branch: { id: 1, location: "Main" },
                user: { id: 1, firstName: "Test", lastName: "Cashier" },
                transactionItems: [
                    { id: 1, quantity: 1, currentPrice: 50, isBundle: false, productId: 9, branchWideOfferId: null },
                ],
            },
        ],
        pagination: { page: 1, limit: 1000, total: 1, totalPages: 1 },
    })),
    getCashierTransaction: vi.fn(async () => null),
    getCashierTransactionSummary: vi.fn(async () => ({
        totals: { transactions: 0, totalSales: 0, discounts: 0, netSales: 0 },
        groups: [],
        dailyRows: [],
        payments: [],
    })),
}));

vi.mock("../src/api/branchInventoryService", () => ({
    getCashierLowStockInventory: vi.fn(async () => ({
        items: [],
        summary: { totalItems: 0, totalCategories: 0, totalStockValue: 0, lowStockCount: 0, outOfStockCount: 0 },
        pagination: { page: 1, limit: 100, total: 0, totalPages: 0 },
    })),
}));

afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    InMemoryStore.setUserContext(null);
});

describe("cashier opening shift flow", () => {
    it("opens the start-shift child route once after login", async () => {
        markCashierOpeningCountPending();
        const router = createMemoryRouter(
            [
                {
                    path: ROUTES.CASHIER.dashboard,
                    element: <Cashier_Dashboard />,
                    children: [{ path: "start-shift", element: <div role="dialog">Start shift</div> }],
                },
            ],
            { initialEntries: [ROUTES.CASHIER.dashboard] }
        );

        render(<RouterProvider router={router} />);

        expect(await screen.findByRole("dialog")).toBeTruthy();
        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.dashboardStartShift);
        expect(window.sessionStorage.getItem("buybuyin:cashier-opening-count-pending")).toBeNull();
    });
});

describe("cashier X-Read popup controls", () => {
    function renderXRead() {
        InMemoryStore.setUserContext({
            id: 1,
            email: "cashier@example.com",
            firstName: "Test",
            lastName: "Cashier",
            role: "CASHIER",
        });
        const router = createMemoryRouter(
            [
                {
                    path: ROUTES.CASHIER.xRead,
                    element: <Cashier_XRead />,
                    children: [
                        { path: "end-shift", element: <div>End shift popup</div> },
                        { path: "report", element: <div>Report popup</div> },
                        { path: "print", element: <div>Print popup</div> },
                        { path: "transactions/:receiptNo/view", element: <div>Transaction popup</div> },
                    ],
                },
            ],
            { initialEntries: [ROUTES.CASHIER.xRead] }
        );

        render(<RouterProvider router={router} />);
        return router;
    }

    it("opens the end-shift route from the X-Read action", async () => {
        const user = userEvent.setup();
        const router = renderXRead();

        await user.click(screen.getByRole("button", { name: /end shift/i }));

        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.xReadEndShift);
    });

    it("opens report and print routes with the current filters", async () => {
        const user = userEvent.setup();
        const router = renderXRead();
        fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-01" } });
        fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-10" } });

        await user.click(screen.getAllByRole("button", { name: "VIEW" })[0]);

        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.xReadReport);
        expect(router.state.location.search).toContain("from=2026-12-01");
        expect(router.state.location.search).toContain("to=2026-12-10");

        await router.navigate(ROUTES.CASHIER.xRead);
        await user.click(screen.getByRole("button", { name: /print/i }));

        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.xReadPrint);
        expect(router.state.location.search).toContain("from=2026-12-01");
    });

    it("opens the selected transaction detail route", async () => {
        const user = userEvent.setup();
        const router = renderXRead();
        const firstTransactionRow = (await screen.findAllByRole("row"))[1];

        await user.click(within(firstTransactionRow).getByRole("button", { name: "VIEW" }));

        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.xReadTransactionView("42"));
    });

    it("logs the cashier out after posting end shift", async () => {
        const user = userEvent.setup();
        const logoutAction = vi.fn(() => redirect(ROUTES.AUTH));
        const router = createMemoryRouter(
            [
                {
                    path: ROUTES.CASHIER.xRead,
                    element: <Outlet />,
                    children: [
                        { path: "end-shift", element: <EndShiftPopup /> },
                        { path: "logout", action: logoutAction },
                    ],
                },
                { path: ROUTES.AUTH, element: <div>Signed out</div> },
            ],
            { initialEntries: [ROUTES.CASHIER.xReadEndShift] }
        );

        render(<RouterProvider router={router} />);

        await user.click(screen.getByRole("button", { name: "Post" }));

        expect(await screen.findByText("Signed out")).toBeTruthy();
        expect(logoutAction).toHaveBeenCalledOnce();
        expect(router.state.location.pathname).toBe(ROUTES.AUTH);
    });
});
