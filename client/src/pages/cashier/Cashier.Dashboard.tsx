// General Imports
import { useEffect } from "react";
import { Outlet } from "react-router";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import Icon from "../../components/Icon";

// Material UI Icons
import { Block, Campaign, LocalOffer, Paid, PriorityHigh, ShoppingCartCheckout, Whatshot } from "@mui/icons-material";

// Hooks
import { useGlobalContext } from "../shared/AccessValidator";
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";
import { consumeCashierOpeningCountPending } from "../../utils/cashierShiftSession";

export function Cashier_Dashboard() {
    const { user } = useGlobalContext();
    const navigate = useNavigatePage();

    useEffect(() => {
        if (consumeCashierOpeningCountPending()) {
            navigate(ROUTES.CASHIER.dashboardStartShift);
        }
    }, [navigate]);

    const cashierName = `${user?.firstName ?? ""}`;
    const syncTime = "67";
    const totalSales = "8500";
    const todayTransactions = "18";
    const productSold = "49";
    const refundsVoid = "3";
    const bestSellingProducts = [
        ["Item 1 - Classic Cotton Crewneck (Black - M)", "SKU-APP-003"],
        ["Item 2 - Premium Pique Polo Shirt (Navy - L)", "SKU-APP-012"],
    ];
    const lowStockProducts = [
        ["SKU-012", "18"],
        ["SKU-099", "5"],
    ];

    return (
        <Card className="w-full">
            <Card.Body className="ui-stagger flex flex-col gap-6 py-6 px-10 bg-cream/20">
                <div className="flex flex-row items-start justify-between gap-4">
                    <Text weight="bold" size="bigger">
                        Hey, {cashierName}!
                    </Text>
                    <Text weight="regular" size="small" variant="off-white">
                        Last Sync: {syncTime} min ago
                    </Text>
                </div>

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
                                    ₱ {totalSales}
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
                                {bestSellingProducts.map((product) => (
                                    <div key={`${product[0]}-${product[1]}`} className="pl-2">
                                        <Text weight="regular" size="medium" variant="crimson">
                                            {product[0]}
                                        </Text>
                                        <Text weight="regular" size="medium" variant="black">
                                            {product[1]}
                                        </Text>
                                    </div>
                                ))}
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
                                {lowStockProducts.map((product) => (
                                    <div key={`${product[0]}-${product[1]}`}>
                                        <Text weight="regular" size="medium" variant="crimson">
                                            {product[0]} [{product[1]} left]
                                        </Text>
                                    </div>
                                ))}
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
