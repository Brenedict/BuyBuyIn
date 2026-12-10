import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { Cashier_PointOfSale } from "../src/pages/cashier/Cashier.PointOfSale";
import { ROUTES } from "../src/routes/Routes";

const posPath = ROUTES.CASHIER.pointOfSale;

function CurrentPath() {
    const { pathname } = useLocation();
    return <output data-testid="current-path">{pathname}</output>;
}

function renderPos() {
    return render(
        <MemoryRouter initialEntries={[posPath]}>
            <Routes>
                <Route path={posPath} element={<Cashier_PointOfSale />}>
                    <Route path="quantity" element={<div data-testid="quantity-popup" />} />
                    <Route path="search" element={<div data-testid="search-popup" />} />
                    <Route path="suspended" element={<div data-testid="suspended-popup" />} />
                </Route>
            </Routes>
            <CurrentPath />
        </MemoryRouter>
    );
}

describe("POS numeric shortcuts", () => {
    it("uses a number for side actions and ignores shortcuts on popup routes", () => {
        renderPos();

        fireEvent.keyDown(window, { code: "Digit2", key: "2" });
        expect(screen.getByTestId("search-popup")).toBeTruthy();

        fireEvent.keyDown(window, { code: "Digit1", key: "1" });
        expect(screen.getByTestId("current-path").textContent).toBe(`${posPath}/search`);
    });

    it("uses Shift+number for bottom actions", () => {
        renderPos();

        fireEvent.keyDown(window, { code: "Digit5", key: "%", shiftKey: true });
        expect(screen.getByTestId("suspended-popup")).toBeTruthy();
    });
});
