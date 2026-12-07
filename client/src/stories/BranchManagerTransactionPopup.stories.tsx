import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import { TransactionItemsView } from "../components/popups/branch-manager/TransactionItemsPopup";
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

const meta = {
    title: "All-Components/BranchManagerTransactionPopup",
    component: TransactionItemsView,
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component: "Popup content showing a transaction's line items for the branch manager transactions page.",
            },
        },
    },
    tags: ["autodocs"],
    decorators: [
        (Story) => (
            <MemoryRouter>
                <div className="min-h-[500px] bg-cream p-6">
                    <Story />
                </div>
            </MemoryRouter>
        ),
    ],
} satisfies Meta<typeof TransactionItemsView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: {
        transaction: mockTransaction,
    },
    parameters: {
        docs: {
            description: {
                story: "Shows a transaction summary with two product lines and one branch-wide offer discount line.",
            },
        },
    },
};
