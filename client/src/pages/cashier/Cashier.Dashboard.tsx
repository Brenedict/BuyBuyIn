// General Imports
import { useEffect, useState } from "react";
import { Outlet } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import Icon from "../../components/Icon";

// Material UI Icons
import { Block, Campaign, LocalOffer, Paid, PriorityHigh, ShoppingCartCheckout, Whatshot } from "@mui/icons-material";

// API Services
import { getCashierTransactions, type TransactionEntry } from "../../api/transactionService";
import { getCashierLowStockInventory } from "../../api/branchInventoryService";
import type { BranchInventoryEntry } from "@buybuyin/shared/schema/branchInventory";

// Hooks
import { useGlobalContext } from "../shared/AccessValidator";
import useNavigatePage from "../../hooks/useNavigatePage";
import { useOfflineStatus } from "../../hooks/useOfflineStatus";
import { ROUTES } from "../../routes/Routes";
import { consumeCashierOpeningCountPending } from "../../utils/cashierShiftSession";
import { formatMoney } from "../../utils/moneyUtils";
import { isCashierTransactionOnDay, manilaTodayString } from "../../utils/cashierToday";

export function Cashier_Dashboard() {
    const { user } = useGlobalContext();
    const navigate = useNavigatePage();

    useEffect(() => {
        if (consumeCashierOpeningCountPending()) {
            navigate(ROUTES.CASHIER.dashboardStartShift);
        }
    }, [navigate]);

    const { lastSyncedAt } = useOfflineStatus();
    const today = manilaTodayString();
    const userId = user?.id;

    // Loading/error are derived from the fetch key (`settledFetchKey`/`fetchError`)
    // instead of being set synchronously in the effect.
    const fetchKey = `${userId ?? ""}|${today}`;
    const [transactions, setTransactions] = useState<TransactionEntry[]>([]);
    const [lowStockItems, setLowStockItems] = useState<BranchInventoryEntry[]>([]);
    const [settledFetchKey, setSettledFetchKey] = useState<string | null>(null);
    const [fetchError, setFetchError] = useState<{ key: string; message: string } | null>(null);

    useEffect(() => {
        let active = true;

        Promise.all([getCashierTransactions(), getCashierLowStockInventory()])
            .then(([transactionResult, inventoryResult]) => {
                if (active) {
                    setTransactions(transactionResult.transactions);
                    setLowStockItems(inventoryResult.items);
                }
            })
            .catch((error) => {
                if (active) {
                    setFetchError({
                        key: fetchKey,
                        message: error instanceof Error ? error.message : "Unable to load dashboard data.",
                    });
                }
            })
            .finally(() => {
                if (active) setSettledFetchKey(fetchKey);
            });

        return () => {
            active = false;
        };
    }, [fetchKey]);

    const isLoading = settledFetchKey !== fetchKey;
    const error = fetchError?.key === fetchKey ? fetchError.message : "";

    const cashierName = `${user?.firstName ?? ""}`;

    // Real offline-sync timestamp from the offline store (no fake sync data).
    const lastSyncedDate = lastSyncedAt ? new Date(lastSyncedAt) : null;
    const syncLabel =
        lastSyncedDate && !Number.isNaN(lastSyncedDate.getTime())
            ? new Intl.DateTimeFormat("en-US", {
                  timeZone: "Asia/Manila",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
              }).format(lastSyncedDate)
            : null;

    const myTransactionsToday = transactions.filter((transaction) =>
        isCashierTransactionOnDay(transaction, userId, today)
    );
    const myCompleteToday = myTransactionsToday.filter((transaction) => transaction.status === "COMPLETE");

    const totalSales = myCompleteToday.reduce((sum, transaction) => sum + transaction.totalPrice, 0);
    const todayTransactions = myCompleteToday.length;
    const productSold = myCompleteToday.reduce(
        (sum, transaction) => sum + transaction.transactionItems.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0
    );
    const refundsVoid = myTransactionsToday.filter(
        (transaction) => transaction.status === "REFUNDED" || transaction.status === "VOID"
    ).length;

    const inventoryByProductId = new Map(lowStockItems.map((item) => [item.product.id, item.product]));

    const quantityByProductId = new Map<number, number>();
    myCompleteToday.forEach((transaction) => {
        transaction.transactionItems.forEach((item) => {
            if (item.productId === null) return;
            quantityByProductId.set(item.productId, (quantityByProductId.get(item.productId) ?? 0) + item.quantity);
        });
    });
    const bestSellingProducts = [...quantityByProductId.entries()]
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, 5)
        .map(([productId, quantity]) => {
            const product = inventoryByProductId.get(productId);
            return {
                productId,
                name: product?.productName ?? `Product #${productId}`,
                detail: product?.sku ? `${product.sku} · ${quantity} sold` : `${quantity} sold`,
            };
        });

    const lowStockProducts = lowStockItems.slice(0, 5).map((item) => ({
        key: item.id,
        label: `${item.product.sku ?? item.product.productName ?? `Product #${item.product.id}`} [${item.quantity} left]`,
    }));

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10 bg-cream/20">
                <div className="flex flex-row items-start justify-between gap-4">
                    <Text weight="bold" size="bigger">
                        Hey, {cashierName}!
                    </Text>
                    <Text weight="regular" size="small" variant="off-white">
                        {syncLabel ? `Last Sync: ${syncLabel}` : "Last sync unavailable"}
                    </Text>
                </div>

                {isLoading && <Text variant="brown">Loading dashboard...</Text>}
                {error && (
                    <Text variant="crimson" role="alert">
                        {error}
                    </Text>
                )}

                <div className="flex flex-row flex-wrap justify-center gap-6">
                    <Card
                        className="min-w-[220px] flex-1 bg-off-white p-[8px]"
                        isGlass={false}
                        dropShadow={false}
                        interactive
                    >
                        <Card.Body className="flex flex-col gap-4">
                            <Text weight="regular" size="medium" variant="crimson">
                                Today's Total Sales
                            </Text>

                            <div className="flex flex-row items-center justify-center gap-4">
                                <Icon icon={LocalOffer} size="bigger" variant="crimson"></Icon>
                                <Text weight="extraBold" size="bigger">
                                    ₱ {formatMoney(totalSales)}
                                </Text>
                            </div>
                        </Card.Body>
                    </Card>

                    <Card
                        className="min-w-[220px] flex-1 bg-off-white p-[8px]"
                        isGlass={false}
                        dropShadow={false}
                        interactive
                    >
                        <Card.Body className="flex flex-col gap-4">
                            <Text weight="regular" size="medium" variant="crimson">
                                Today's Transactions
                            </Text>

                            <div className="flex flex-row items-center justify-center gap-4">
                                <Icon icon={Paid} size="bigger" variant="crimson"></Icon>
                                <Text weight="extraBold" size="bigger">
                                    {todayTransactions}
                                </Text>
                            </div>
                        </Card.Body>
                    </Card>

                    <Card
                        className="min-w-[220px] flex-1 bg-off-white p-[8px]"
                        isGlass={false}
                        dropShadow={false}
                        interactive
                    >
                        <Card.Body className="flex flex-col gap-4">
                            <Text weight="regular" size="medium" variant="crimson">
                                Products Sold
                            </Text>

                            <div className="flex flex-row items-center justify-center gap-4">
                                <Icon icon={ShoppingCartCheckout} size="bigger" variant="crimson"></Icon>
                                <Text weight="extraBold" size="bigger">
                                    {productSold}
                                </Text>
                            </div>
                        </Card.Body>
                    </Card>

                    <Card
                        className="min-w-[220px] flex-1 bg-off-white p-[8px]"
                        isGlass={false}
                        dropShadow={false}
                        interactive
                    >
                        <Card.Body className="flex flex-col gap-4">
                            <Text weight="regular" size="medium" variant="crimson">
                                Refunds & Voids
                            </Text>

                            <div className="flex flex-row items-center justify-center gap-4">
                                <Icon icon={Block} size="bigger" variant="crimson"></Icon>
                                <Text weight="extraBold" size="bigger">
                                    {refundsVoid}
                                </Text>
                            </div>
                        </Card.Body>
                    </Card>
                </div>

                <div className="flex flex-col gap-3">
                    <div className="flex flex-row items-center gap-6">
                        <div className="flex flex-row items-center gap-2">
                            <Icon icon={Campaign} size="iconHero" variant="crimson"></Icon>
                            <Text size="mediumBig" weight="extraBold">
                                Announcement:
                            </Text>
                        </div>

                        <div className="h-[1px] flex-1 bg-crimson"></div>
                    </div>
                    <Text weight="regular" size="description" variant="black" className="px-10">
                        The 12% off Independence Day Sale starts this Friday! Please ensure your local terminal caches
                        are fully synced before opening shifts. Reach out to your Branch Manager if promo tags do not
                        render on screen.
                    </Text>
                </div>

                <div className="flex flex-row flex-wrap gap-5">
                    <Card className="min-w-[320px] flex-[7] bg-off-white p-2" isGlass={false} interactive>
                        <Card.Body className="flex flex-row flex-wrap items-start gap-4">
                            <div className="flex min-w-[220px] flex-row items-center gap-2">
                                <Icon icon={Whatshot} size="iconHero" variant="crimson"></Icon>
                                <Text weight="bold" size="medium" variant="crimson">
                                    Best Selling Products:
                                </Text>
                            </div>

                            <div className="flex-1 space-y-3">
                                {bestSellingProducts.length ? (
                                    bestSellingProducts.map((product) => (
                                        <div key={product.productId} className="pl-2">
                                            <Text weight="regular" size="medium" variant="crimson">
                                                {product.name}
                                            </Text>
                                            <Text weight="regular" size="medium" variant="black">
                                                {product.detail}
                                            </Text>
                                        </div>
                                    ))
                                ) : (
                                    <Text weight="regular" size="medium" variant="black" className="pl-2">
                                        No sales yet today.
                                    </Text>
                                )}
                            </div>
                        </Card.Body>
                    </Card>

                    <Card className="min-w-[260px] flex-[3] bg-off-white p-2" isGlass={false} interactive>
                        <Card.Body className="space-y-3">
                            <div className="flex flex-row items-center justify-between gap-2">
                                <Text weight="bold" size="medium" variant="crimson">
                                    Low-Stock Products:
                                </Text>
                                <Icon icon={PriorityHigh} size="iconHero" variant="crimson"></Icon>
                            </div>

                            <div className="space-y-2">
                                {lowStockProducts.length ? (
                                    lowStockProducts.map((product) => (
                                        <div key={product.key}>
                                            <Text weight="regular" size="medium" variant="crimson">
                                                {product.label}
                                            </Text>
                                        </div>
                                    ))
                                ) : (
                                    <Text weight="regular" size="medium" variant="crimson">
                                        No low-stock products.
                                    </Text>
                                )}
                            </div>
                        </Card.Body>
                    </Card>
                </div>
            </Card.Body>

            <Outlet />
        </Card>
    );
}

export default Cashier_Dashboard;
