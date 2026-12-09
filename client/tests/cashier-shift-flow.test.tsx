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
import { TABLE_XREAD } from "../src/TESTINGDATA/xreadData";

afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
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
        const firstTransactionRow = screen.getAllByRole("row")[1];

        await user.click(within(firstTransactionRow).getByRole("button", { name: "VIEW" }));

        expect(router.state.location.pathname).toBe(ROUTES.CASHIER.xReadTransactionView(TABLE_XREAD[0].receiptNo));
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
