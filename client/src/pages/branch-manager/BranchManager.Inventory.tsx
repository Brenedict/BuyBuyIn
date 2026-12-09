import { Form, Outlet, useLoaderData } from "react-router";
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import SearchInput from "../../components/inputs/SearchInput";
import { PrimarySecondaryText } from "../../components/partials/TablePartials";
import { useFormSearchParams } from "../../hooks/useFormSearchParams";
import useNavigatePage from "../../hooks/useNavigatePage";
import { NumberFormat } from "../../utils/chartConfigs";
import { ROUTES } from "../../routes/Routes";
import type { MaterialIcon } from "../../types/common";

// BuyBuyIn Shared Imports
import type { BranchInventoryEntry, BranchInventoryListResponse } from "@buybuyin/shared/schema/branchInventory";

import AddIcon from "@mui/icons-material/Add";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import RemoveShoppingCartOutlinedIcon from "@mui/icons-material/RemoveShoppingCartOutlined";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import DeleteForeverOutlinedIcon from "@mui/icons-material/DeleteForeverOutlined";

function formatThreshold(reorderThreshold: number) {
    return `≤ ${reorderThreshold} units`;
}

// Case-insensitive "contains" match across the given fields. Empty query matches everything.
function matchesQuery(query: string, fields: Array<string | number | null | undefined>) {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return fields.some((field) => String(field ?? "").toLowerCase().includes(needle));
}

function matchesItem(item: BranchInventoryEntry, query: string) {
    return matchesQuery(query, [
        item.product.productName,
        item.product.sku,
        item.product.category?.categoryName,
        item.product.supplier?.supplierName,
    ]);
}

// Page-local components
interface StatCardProps {
    icon: MaterialIcon;
    title: string;
    value: string;
    subtitle: string;
}

function InventoryStatCard({ icon, title, value, subtitle }: StatCardProps) {
    return (
        <Card className="grow" isGlass={false}>
            <Card.Body className="flex flex-col gap-1">
                <Text
                    size="normal"
                    weight="extraBold"
                    variant="crimson"
                    svg={{ icon, size: "normal", variant: "crimson", position: "left", gap: "small" }}
                >
                    {title}
                </Text>
                <Text size="large" weight="extraBold" variant="crimson">
                    {value}
                </Text>
                <Text size="description" variant="slate-light">
                    {subtitle}
                </Text>
            </Card.Body>
        </Card>
    );
}

function ItemRowActions({ id }: { id: string }) {
    const navigate = useNavigatePage();

    return (
        <div className="flex items-center gap-2 justify-center">
            <Button
                size="small"
                variant="secondary"
                className="border-0! shadow!"
                leftIcon={AddShoppingCartOutlinedIcon}
                onClick={() => navigate(ROUTES.BRANCH_MANAGER.inventoryItemRestock(String(id)), true)}
            >
                Restock
            </Button>
            <Button
                size="small"
                variant="main"
                className="border-0! shadow!"
                leftIcon={DeleteForeverOutlinedIcon}
                onClick={() => navigate(ROUTES.BRANCH_MANAGER.inventoryItemDelete(String(id)), true)}
            >
                Delete
            </Button>
        </div>
    );
}

function renderOutOfStockRow(item: BranchInventoryEntry) {
    return (
        <Table.Row key={item.id}>
            <Table.Data wrapWords>
                <PrimarySecondaryText primary={item.product.productName} secondary={item.product.sku} />
            </Table.Data>
            <Table.Data text={item.product.category?.categoryName ?? "—"} />
            <Table.Data text={formatThreshold(item.reorderThreshold)} />
            <Table.Data text={NumberFormat(item.unitPrice, "₱")} />
            <Table.Data text={item.product.supplier?.supplierName ?? "—"} wrapWords />
            <Table.Data>
                <ItemRowActions id={String(item.id)} />
            </Table.Data>
        </Table.Row>
    );
}

// Main page
export function BranchManager_Inventory() {
    const { items, summary } = useLoaderData<BranchInventoryListResponse>();
    // One query param per table so searching one table does not filter the others.
    const { values, handleChange } = useFormSearchParams({
        outOfStockSearch: "",
        stockSearch: "",
    });

    const outOfStock = items.filter(
        (item) => item.status === "OUT_OF_STOCK" && matchesItem(item, values.outOfStockSearch)
    );
    const currentStock = items.filter(
        (item) => item.status !== "OUT_OF_STOCK" && matchesItem(item, values.stockSearch)
    );

    // Used for redirecting
    const navigate = useNavigatePage();

    const handleAddItem = () => {
        navigate(ROUTES.BRANCH_MANAGER.inventoryItemAdd, true);
    };

    const formatStockLevel = (item: BranchInventoryEntry) => {
        if (item.status === "LOW_STOCK") return `${item.quantity} (Low Stock)`;
        return `${item.quantity}`;
    };

    return (
        <Card className="w-full">
            <Card.Body className="flex flex-col gap-8 py-6 px-10">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <Text variant="crimson" size="large" weight="extraBold">
                            Inventory Tracking
                        </Text>
                        <Text variant="brown" size="big" weight="light" className="leading-snug">
                            Monitor stock and stay ahead of restocking
                        </Text>
                    </div>

                    <Button type="button" leftIcon={AddIcon} onClick={handleAddItem}>
                        Add Item
                    </Button>
                </div>

                {/* Stat Cards */}
                <div className="flex flex-wrap gap-5">
                    <InventoryStatCard
                        icon={Inventory2OutlinedIcon}
                        title="Total Items"
                        value={summary.totalItems.toLocaleString()}
                        subtitle={`Across ${summary.totalCategories} categories`}
                    />
                    <InventoryStatCard
                        icon={PaymentsOutlinedIcon}
                        title="Total Stock Value"
                        value={NumberFormat(summary.totalStockValue, "₱")}
                        subtitle="Last update today"
                    />
                    <InventoryStatCard
                        icon={WarningAmberOutlinedIcon}
                        title="Low Stock Items"
                        value={summary.lowStockCount.toLocaleString()}
                        subtitle="Near reorder threshold"
                    />
                    <InventoryStatCard
                        icon={RemoveShoppingCartOutlinedIcon}
                        title="Out of Stock"
                        value={summary.outOfStockCount.toLocaleString()}
                        subtitle="Requires immediate action"
                    />
                </div>

                {/* Out of Stock Table */}
                <Card isGlass={false}>
                    <Card.Header centerContent bordered>
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Out of Stock
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <div className="px-4 py-3 border-b border-brown/20">
                            <Form onChange={handleChange}>
                                <SearchInput
                                    name="outOfStockSearch"
                                    placeholder="Search out of stock items..."
                                    defaultValue={values.outOfStockSearch}
                                    className="w-80"
                                />
                            </Form>
                        </div>
                        <Table
                            bordered={false}
                            shadow={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 5,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="out_of_stock_page"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Item" size="big" />
                                <Table.Header text="Category" size="big" />
                                <Table.Header text="Reorder Threshold" size="big" />
                                <Table.Header text="Unit Price" size="big" />
                                <Table.Header text="Supplier" size="big" />
                                <Table.Header text="Actions" size="big" />
                            </Table.Row>
                            {outOfStock.map(renderOutOfStockRow)}
                        </Table>
                    </Card.Body>
                </Card>

                {/* Current Stock Levels Table */}
                <Card isGlass={false}>
                    <Card.Header centerContent bordered>
                        <Text variant="crimson" size="bigger" weight="extraBold">
                            Current Stock Levels
                        </Text>
                    </Card.Header>
                    <Card.Body removePadding>
                        <div className="px-4 py-3 border-b border-brown/20">
                            <Form onChange={handleChange}>
                                <SearchInput
                                    name="stockSearch"
                                    placeholder="Search current stock..."
                                    defaultValue={values.stockSearch}
                                    className="w-80"
                                />
                            </Form>
                        </div>
                        <Table
                            bordered={false}
                            shadow={false}
                            rounded={false}
                            pagination={{
                                bgVariant: "cream-muted",
                                borderVariant: "brown",
                                borderedTop: true,
                                maxItems: 10,
                                textSize: "description",
                                textVariant: "crimson",
                                textWeight: "medium",
                            }}
                            pageKey="current_stock_page"
                        >
                            <Table.Row borderedBottom>
                                <Table.Header text="Item" size="big" />
                                <Table.Header text="Category" size="big" />
                                <Table.Header text="Stock Level" size="big" />
                                <Table.Header text="Reorder Threshold" size="big" />
                                <Table.Header text="Unit Price" size="big" />
                                <Table.Header text="Supplier" size="big" />
                                <Table.Header text="Actions" size="big" />
                            </Table.Row>
                            {currentStock.map((item) => (
                                <Table.Row key={item.id}>
                                    <Table.Data wrapWords>
                                        <PrimarySecondaryText
                                            primary={item.product.productName}
                                            secondary={item.product.sku}
                                        />
                                    </Table.Data>
                                    <Table.Data text={item.product.category?.categoryName ?? "—"} />
                                    <Table.Data text={formatStockLevel(item)} />
                                    <Table.Data text={formatThreshold(item.reorderThreshold)} />
                                    <Table.Data text={NumberFormat(item.unitPrice, "₱")} />
                                    <Table.Data text={item.product.supplier?.supplierName ?? "—"} wrapWords />
                                    <Table.Data>
                                        <ItemRowActions id={String(item.id)} />
                                    </Table.Data>
                                </Table.Row>
                            ))}
                        </Table>
                    </Card.Body>
                </Card>
            </Card.Body>

            {
                // Displays all global and page popups
                <Outlet />
            }
        </Card>
    );
}

export default BranchManager_Inventory;