import type { Meta, StoryObj } from "@storybook/react-vite";
import { createMemoryRouter, RouterProvider } from "react-router";

import { BranchManagerTransactionPopup } from "../components/popups/branch-manager/TransactionPopup";
import type { TransactionEntry } from "../api/transactionService";

import "../index.css";

const mockTransaction: TransactionEntry = {
    id: 1042,
    totalPrice: 487.5,
    dateofTransaction: "2026-06-10T14:30:00.000Z",
    paymentMethod: "CASH",
    status: "COMPLETE",
    discount: 25,
    branch: { id: 1, location: "Main Branch" },
    user: { id: 7, firstName: "Juan", lastName: "Dela Cruz" },
    transactionItems: [
        {
            id: 1,
            quantity: 2,
            currentPrice: 150,
            isBundle: false,
            productId: 101,
            branchWideOfferId: null,
        },
        {
            id: 2,
            quantity: 3,
            currentPrice: 62.5,
            isBundle: true,
            productId: 205,
            branchWideOfferId: null,
        },
        {
            id: 3,
            quantity: 1,
            currentPrice: 25,
            isBundle: false,
            productId: null,
            branchWideOfferId: 9,
        },
    ],
};

function StoryRender() {
    const router = createMemoryRouter(
        [
            {
                path: "/",
                element: <BranchManagerTransactionPopup returnTo="/branch-manager/transactions" />,
                loader: () => mockTransaction,
            },
        ],
        { initialEntries: ["/"] }
    );

    return <RouterProvider router={router} />;
}

const meta = {
    title: "All-Components/BranchManagerTransactionPopup",
    component: StoryRender,
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "Popup showing a branch manager transaction's details using real transaction data shape and the print flow.",
            },
        },
    },
    tags: ["autodocs"],
} satisfies Meta<typeof StoryRender>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
