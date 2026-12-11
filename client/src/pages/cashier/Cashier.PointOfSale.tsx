// General Imports
import { Outlet, useLocation } from "react-router";
import { useEffect, useEffectEvent, useState } from "react";

// Components
import { Card } from "../../components/Card";
import { Text } from "../../components/Text";
import { Button } from "../../components/Button";
import Table from "../../components/Table";
import useNavigatePage from "../../hooks/useNavigatePage";
import { ROUTES } from "../../routes/Routes";
import type { BranchInventoryProduct } from "@buybuyin/shared/schema/branchInventory";
import type { BranchWideOfferEntry } from "@buybuyin/shared/schema/branchWideOffer";
import {
    createPosGatewayPayment,
    createPosTransaction,
    fetchPosBranchWideOffers,
    searchPosInventory,
} from "../../api/posService";
import InMemoryStore from "../../api/inMemoryStore";
import { useOfflineStatus } from "../../hooks/useOfflineStatus";
import { fetchAndImportPosSnapshot } from "../../offline/snapshotImport";
import { decrementLocalInventory } from "../../offline/posRepository";
import { enqueueOfflineTransaction, refreshPendingCount } from "../../offline/sync";
import {
    PosProvider,
    type PosBundleLine,
    type PosCartLine,
    type SeniorDiscountCustomer,
    type SuspendedPosSale,
} from "../../context/PosContext";

import { formatTransactionId } from "../../utils/formatId";

import { Add, Remove } from "@mui/icons-material";

type PaymentMethod = "CASH" | "ECASH" | "CARD";

const SUSPENDED_SALES_STORAGE_KEY = "buybuyin.cashier.suspended-sales";

const isStoredProduct = (value: unknown): value is BranchInventoryProduct => {
    if (!value || typeof value !== "object") return false;
    const product = value as Partial<BranchInventoryProduct>;
    return (
        Number.isInteger(product.id) &&
        typeof product.productName === "string" &&
        typeof product.basePrice === "number" &&
        Number.isFinite(product.basePrice) &&
        typeof product.shelfPrice === "number" &&
        Number.isFinite(product.shelfPrice) &&
        typeof product.sku === "string"
    );
};

const readSuspendedSales = (): SuspendedPosSale[] => {
    try {
        const stored = window.localStorage.getItem(SUSPENDED_SALES_STORAGE_KEY);
        if (!stored) return [];

        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed)) return [];

        return parsed.filter((sale): sale is SuspendedPosSale => {
            if (!sale || typeof sale !== "object") return false;
            const candidate = sale as Partial<SuspendedPosSale>;
            const customer = candidate.seniorDiscountCustomer;
            const validCustomer =
                customer === null ||
                (typeof customer === "object" && typeof customer.id === "string" && typeof customer.name === "string");

            return (
                typeof candidate.id === "string" &&
                typeof candidate.createdAt === "string" &&
                typeof candidate.amountDue === "number" &&
                Number.isFinite(candidate.amountDue) &&
                candidate.amountDue >= 0 &&
                validCustomer &&
                Array.isArray(candidate.cart) &&
                (candidate.cart.length > 0 ||
                    (Array.isArray(candidate.bundleLines) && candidate.bundleLines.length > 0)) &&
                candidate.cart.every(
                    (line) =>
                        line && Number.isInteger(line.quantity) && line.quantity > 0 && isStoredProduct(line.product)
                )
            );
        });
    } catch {
        return [];
    }
};

const saveSuspendedSales = (sales: SuspendedPosSale[]): boolean => {
    try {
        window.localStorage.setItem(SUSPENDED_SALES_STORAGE_KEY, JSON.stringify(sales));
        return true;
    } catch {
        return false;
    }
};

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(amount);

function HotkeyLabel({ label, shortcut }: { label: string; shortcut: string }) {
    return (
        <span className="inline-flex w-full items-center justify-between gap-2">
            <span>{label}</span>
            <kbd className="shrink-0 text-2xs font-normal normal-case opacity-45" aria-hidden="true">
                {shortcut}
            </kbd>
        </span>
    );
}

function SideBar({ isRetail, onToggleRetail }: { isRetail: boolean; onToggleRetail: () => void }) {
    const navigate = useNavigatePage();

    return (
        <nav className="flex flex-col justify-center p-[1.25rem] gap-[1.5rem] rounded-[10px] bg-cream/40 card-glass-effect card-drop-shadow [&>button>div]:w-full">
            {/*TODO: Remove this button I think because its redundant*/}
            <Button variant="grey" size="medium" onClick={() => navigate("quantity")}>
                <HotkeyLabel label="QTY" shortcut="1" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("search")}>
                <HotkeyLabel label="SEARCH ITEM" shortcut="2" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("discount")}>
                <HotkeyLabel label="DISC" shortcut="3" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("overall")}>
                <HotkeyLabel label="OVDISC" shortcut="4" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("checkprice")}>
                <HotkeyLabel label="CHK PRC" shortcut="5" />
            </Button>
            <Button variant={isRetail ? "main" : "secondary"} size="medium" onClick={onToggleRetail}>
                <HotkeyLabel label={isRetail ? "Retail" : "Wholesale"} shortcut="6" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("reprint")}>
                <HotkeyLabel label="REPRINT" shortcut="7" />
            </Button>
            {/*TODO: Remove this button I think because its redundant*/}
            <Button variant="grey" size="medium" onClick={() => navigate("suspended")}>
                <HotkeyLabel label="SUSPENDED" shortcut="8" />
            </Button>
            <Button variant="grey" size="medium" onClick={() => navigate("cashout")}>
                <HotkeyLabel label="CASHOUT" shortcut="9" />
            </Button>
        </nav>
    );
}
export function Cashier_PointOfSale() {
    //TODO: Temporary search workaround to be changed once pop ups are approved
    const navigate = useNavigatePage();
    const offline = useOfflineStatus();
    const [isRetail, setIsRetail] = useState(true);
    const [cart, setCart] = useState<PosCartLine[]>([]);
    const [quantityProduct, setQuantityProduct] = useState<BranchInventoryProduct | null>(null);
    const [suspendedSales, setSuspendedSales] = useState<SuspendedPosSale[]>(readSuspendedSales);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState("");
    const [checkoutNotice, setCheckoutNotice] = useState("");
    const [lastTransactionId, setLastTransactionId] = useState<number | null>(null);
    const [branchOffers, setBranchOffers] = useState<BranchWideOfferEntry[]>([]);
    const [selectedOverallOfferId, setSelectedOverallOfferId] = useState<number | null>(null);
    const [bundleLines, setBundleLines] = useState<PosBundleLine[]>([]);

    useEffect(() => {
        void refreshPendingCount();
    }, []);

    useEffect(() => {
        let cancelled = false;
        void fetchPosBranchWideOffers()
            .then((offers) => {
                if (!cancelled) setBranchOffers(offers);
            })
            .catch(() => {
                if (!cancelled) setBranchOffers([]);
            });
        return () => {
            cancelled = true;
        };
    }, [offline.isOffline]);

    useEffect(() => {
        if (!offline.isOffline) {
            void fetchAndImportPosSnapshot();
        }
    }, [offline.isOffline]);

    useEffect(() => {
        if (offline.isOffline && paymentMethod !== "CASH") {
            setPaymentMethod("CASH");
        }
    }, [offline.isOffline, paymentMethod]);

    const getBasePrice = (product: BranchInventoryProduct) => (isRetail ? product.shelfPrice : product.basePrice);

    const roundMoney = (value: number): number => Math.round(value * 100) / 100;
    const getDiscountedUnitPrice = (price: number, discountType: "PERCENTAGE" | "FIXED_VALUE", value: number): number =>
        Math.max(0, roundMoney(discountType === "FIXED_VALUE" ? price - value : price * (1 - value / 100)));

    const getBundleTotals = (offer: BranchWideOfferEntry) => ({
        totalRetail: roundMoney(
            offer.products.reduce((sum, product) => sum + product.shelfPrice * product.requiredQuantity, 0)
        ),
        totalWholesale: roundMoney(
            offer.products.reduce((sum, product) => sum + product.basePrice * product.requiredQuantity, 0)
        ),
        promoRetail: roundMoney(
            offer.products.reduce(
                (sum, product) =>
                    sum +
                    getDiscountedUnitPrice(product.shelfPrice, product.discountType, product.unitDiscountValue) *
                        product.requiredQuantity,
                0
            )
        ),
        promoWholesale: roundMoney(
            offer.products.reduce(
                (sum, product) =>
                    sum +
                    getDiscountedUnitPrice(product.basePrice, product.discountType, product.unitDiscountValue) *
                        product.requiredQuantity,
                0
            )
        ),
    });

    const getBundleUnitPrice = (offer: BranchWideOfferEntry): number => {
        const totals = getBundleTotals(offer);
        return isRetail ? totals.promoRetail : totals.promoWholesale;
    };

    const getBundleBaseTotal = (offer: BranchWideOfferEntry): number => {
        const totals = getBundleTotals(offer);
        return isRetail ? totals.totalRetail : totals.totalWholesale;
    };

    const itemCount =
        cart.reduce((total, line) => total + line.quantity, 0) +
        bundleLines.reduce((total, line) => total + line.quantity, 0);

    const isOfferActiveNow = (offer: BranchWideOfferEntry): boolean => {
        if (offer.offerStatus !== "ENABLED") return false;
        if (offer.myBranchStatus === "DISABLED") return false;
        // Server returns date-only strings (YYYY-MM-DD), so compare calendar dates inclusively.
        // An instant comparison would exclude an offer for most of its end date.
        const today = new Date();
        const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
            today.getDate()
        ).padStart(2, "0")}`;
        return offer.startDate.slice(0, 10) <= todayString && todayString <= offer.endDate.slice(0, 10);
    };

    const applicableOverallOffers = branchOffers.filter(
        (offer) => offer.offerType === "OVERALL" && isOfferActiveNow(offer)
    );
    const applicableBundleOffers = branchOffers.filter(
        (offer) => offer.offerType === "INDIVIDUAL" && isOfferActiveNow(offer)
    );
    const selectedOverallOffer = applicableOverallOffers.find((offer) => offer.id === selectedOverallOfferId) ?? null;

    // Overall offers discount each standalone unit individually; bundle lines are excluded.
    const getStandaloneUnitPrice = (product: BranchInventoryProduct, offer: BranchWideOfferEntry | null): number => {
        const baseUnitPrice = getBasePrice(product);
        if (!offer || offer.discountType === null || offer.overallDiscountValue === null) return baseUnitPrice;
        return getDiscountedUnitPrice(baseUnitPrice, offer.discountType, offer.overallDiscountValue);
    };
    const getEffectiveUnitPrice = (product: BranchInventoryProduct) =>
        getStandaloneUnitPrice(product, selectedOverallOffer);

    const computeOverallDiscount = (offer: BranchWideOfferEntry | null): number => {
        if (!offer || offer.overallDiscountValue === null || offer.discountType === null) return 0;
        const baseSubtotal = cart.reduce((sum, line) => sum + getBasePrice(line.product) * line.quantity, 0);
        const aggregate = cart.reduce(
            (sum, line) =>
                sum + (getBasePrice(line.product) - getStandaloneUnitPrice(line.product, offer)) * line.quantity,
            0
        );
        return roundMoney(Math.min(Math.max(aggregate, 0), Math.max(baseSubtotal, 0)));
    };

    // Standalone subtotal after the per-unit overall discount; senior discount is based on this amount.
    const subtotal = cart.reduce((total, line) => total + getEffectiveUnitPrice(line.product) * line.quantity, 0);
    const [seniorDiscountCustomer, setSeniorDiscountCustomer] = useState<SeniorDiscountCustomer | null>(null);
    const appliedDiscount = seniorDiscountCustomer ? Math.round(subtotal * 0.2 * 100) / 100 : 0;
    const overallDiscount = computeOverallDiscount(selectedOverallOffer);
    const bundleSubtotal = roundMoney(
        bundleLines.reduce((sum, line) => sum + getBundleUnitPrice(line.offer) * line.quantity, 0)
    );
    const total = Math.max(0, Math.round((subtotal + bundleSubtotal - appliedDiscount) * 100) / 100);
    const hasCheckoutItems = cart.length > 0 || bundleLines.length > 0;
    const vatAmount = Math.round(((total * 12) / 112) * 100) / 100;

    const addProduct = (product: BranchInventoryProduct) => {
        setQuantityProduct(product);
        setCart((currentCart) => {
            const existing = currentCart.find((line) => line.product.id === product.id);
            if (existing) {
                return currentCart.map((line) =>
                    line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line
                );
            }

            return [...currentCart, { product, quantity: 1 }];
        });
        setLastTransactionId(null);
        setCheckoutError("");
    };

    const changeQuantity = (productId: number, amount: number) => {
        setCart((currentCart) =>
            currentCart
                .map((line) => (line.product.id === productId ? { ...line, quantity: line.quantity + amount } : line))
                .filter((line) => line.quantity > 0)
        );
        setLastTransactionId(null);
    };

    const addBundle = (offer: BranchWideOfferEntry) => {
        setBundleLines((currentLines) => {
            const existing = currentLines.find((line) => line.offer.id === offer.id);
            if (existing) {
                return currentLines.map((line) =>
                    line.offer.id === offer.id ? { ...line, quantity: line.quantity + 1 } : line
                );
            }
            return [...currentLines, { offer, quantity: 1 }];
        });
        setLastTransactionId(null);
        setCheckoutError("");
    };

    const changeBundleQuantity = (offerId: number, amount: number) => {
        setBundleLines((currentLines) =>
            currentLines
                .map((line) => (line.offer.id === offerId ? { ...line, quantity: line.quantity + amount } : line))
                .filter((line) => line.quantity > 0)
        );
        setLastTransactionId(null);
    };

    const setProductQuantity = (product: BranchInventoryProduct, quantity: number) => {
        if (!Number.isInteger(quantity) || quantity < 1) return;

        setCart((currentCart) => {
            const alreadyInCart = currentCart.some((line) => line.product.id === product.id);
            if (!alreadyInCart) return [...currentCart, { product, quantity }];

            return currentCart.map((line) => (line.product.id === product.id ? { ...line, quantity } : line));
        });
        setLastTransactionId(null);
    };

    const openQuantityPopup = (product: BranchInventoryProduct) => {
        setQuantityProduct(product);
        navigate("quantity");
    };

    const suspendCurrentSale = () => {
        if (!hasCheckoutItems) return;
        const sale: SuspendedPosSale = {
            id: `S-${Date.now()}`,
            cart: cart.map((line) => ({ ...line })),
            bundleLines: bundleLines.map((line) => ({ offer: line.offer, quantity: line.quantity })),
            selectedOverallOfferId,
            seniorDiscountCustomer,
            createdAt: new Date().toISOString(),
            amountDue: total,
        };
        const nextSuspendedSales = [sale, ...suspendedSales];
        setSuspendedSales(nextSuspendedSales);
        if (!saveSuspendedSales(nextSuspendedSales)) {
            setCheckoutError("Suspended sale is temporary because browser storage is unavailable.");
        }
        setCart([]);
        setBundleLines([]);
        setSeniorDiscountCustomer(null);
        setSelectedOverallOfferId(null);
    };

    const resumeSuspendedSale = (saleId: string) => {
        const sale = suspendedSales.find((candidate) => candidate.id === saleId);
        if (!sale) return;

        let nextSuspendedSales: SuspendedPosSale[];
        if (hasCheckoutItems) {
            const currentSale: SuspendedPosSale = {
                id: `S-${Date.now()}`,
                cart: cart.map((line) => ({ ...line })),
                bundleLines: bundleLines.map((line) => ({ offer: line.offer, quantity: line.quantity })),
                selectedOverallOfferId,
                seniorDiscountCustomer,
                createdAt: new Date().toISOString(),
                amountDue: total,
            };
            nextSuspendedSales = [currentSale, ...suspendedSales.filter((candidate) => candidate.id !== saleId)];
        } else {
            nextSuspendedSales = suspendedSales.filter((candidate) => candidate.id !== saleId);
        }

        setSuspendedSales(nextSuspendedSales);
        if (!saveSuspendedSales(nextSuspendedSales)) {
            setCheckoutError("Suspended sales could not be updated in browser storage.");
        }

        setCart(sale.cart);
        setBundleLines(sale.bundleLines ?? []);
        setSelectedOverallOfferId(sale.selectedOverallOfferId ?? null);
        setSeniorDiscountCustomer(sale.seniorDiscountCustomer);
        setLastTransactionId(null);
    };

    const voidCurrentSale = () => {
        setCart([]);
        setBundleLines([]);
        setSeniorDiscountCustomer(null);
        setSelectedOverallOfferId(null);
        setCheckoutError("");
        setLastTransactionId(null);
    };

    const voidProduct = (productId: number) => {
        setCart((currentCart) => currentCart.filter((line) => line.product.id !== productId));
        if (cart.length === 1 && cart[0]?.product.id === productId) {
            setSeniorDiscountCustomer(null);
        }
        setCheckoutError("");
        setLastTransactionId(null);
    };

    const completePayment = async (method: PaymentMethod): Promise<number> => {
        if (!hasCheckoutItems || isSubmitting) throw new Error("There are no items to pay for.");

        if (offline.isOffline && method !== "CASH") {
            const message = "Only cash payments are available while offline.";
            setCheckoutError(message);
            throw new Error(message);
        }

        setIsSubmitting(true);
        setCheckoutError("");
        setCheckoutNotice("");
        try {
            const productItems = cart.map((line) => ({
                productId: line.product.id,
                quantity: line.quantity,
                currentPrice: getBasePrice(line.product),
                isBundle: false,
            }));
            const bundleItems = bundleLines.map((line) => ({
                branchWideOfferId: line.offer.id,
                quantity: line.quantity,
                currentPrice: getBundleUnitPrice(line.offer),
                isBundle: true,
            }));
            const transactionItems = [
                ...productItems,
                ...bundleItems,
                ...(selectedOverallOffer
                    ? [
                          {
                              branchWideOfferId: selectedOverallOffer.id,
                              quantity: 1,
                              currentPrice: 0,
                              isBundle: true,
                          },
                      ]
                    : []),
            ];

            if (offline.isOffline) {
                const user = InMemoryStore.getUserContext();
                const idempotencyKey = crypto.randomUUID();
                const totalPrice = Math.max(
                    0,
                    Math.round(
                        (productItems.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0) +
                            bundleItems.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0) -
                            overallDiscount -
                            appliedDiscount) *
                            100
                    ) / 100
                );

                await enqueueOfflineTransaction({
                    idempotencyKey,
                    userId: user?.id,
                    totalPrice,
                    dateofTransaction: new Date().toISOString(),
                    paymentMethod: "CASH",
                    status: "COMPLETE",
                    discount: appliedDiscount,
                    items: transactionItems,
                });

                const localDecrements = new Map<number, number>();
                for (const item of productItems) {
                    localDecrements.set(item.productId, (localDecrements.get(item.productId) ?? 0) + item.quantity);
                }
                for (const line of bundleLines) {
                    for (const component of line.offer.products) {
                        const needed = component.requiredQuantity * line.quantity;
                        localDecrements.set(
                            component.productId,
                            (localDecrements.get(component.productId) ?? 0) + needed
                        );
                    }
                }
                await decrementLocalInventory(
                    [...localDecrements.entries()].map(([productId, quantity]) => ({ productId, quantity }))
                );

                const localReceiptId = Date.now();
                setLastTransactionId(localReceiptId);
                setCart([]);
                setBundleLines([]);
                setSeniorDiscountCustomer(null);
                setSelectedOverallOfferId(null);
                setCheckoutNotice("Offline cash sale saved locally. It will sync when connection returns.");
                return localReceiptId;
            }

            const result = await createPosTransaction({
                paymentMethod: method,
                discount: appliedDiscount,
                items: transactionItems,
            });
            setLastTransactionId(result.transaction.id);
            setCart([]);
            setBundleLines([]);
            setSeniorDiscountCustomer(null);
            setSelectedOverallOfferId(null);
            return result.transaction.id;
        } catch (error) {
            setCheckoutError(error instanceof Error ? error.message : "Unable to complete this transaction.");
            throw error;
        } finally {
            setIsSubmitting(false);
        }
    };

    const startGatewayPayment = async (method: Exclude<PaymentMethod, "CASH">) => {
        if (!hasCheckoutItems || isSubmitting) throw new Error("There are no items to pay for.");
        if (offline.isOffline) {
            const message = "E-cash/card payments are unavailable while offline. Use cash.";
            setCheckoutError(message);
            throw new Error(message);
        }

        setIsSubmitting(true);
        setCheckoutError("");
        setCheckoutNotice("");
        try {
            return await createPosGatewayPayment({
                paymentMethod: method,
                discount: appliedDiscount,
                items: [
                    ...cart.map((line) => ({
                        productId: line.product.id,
                        quantity: line.quantity,
                        currentPrice: getBasePrice(line.product),
                        isBundle: false,
                    })),
                    ...bundleLines.map((line) => ({
                        branchWideOfferId: line.offer.id,
                        quantity: line.quantity,
                        currentPrice: getBundleUnitPrice(line.offer),
                        isBundle: true,
                    })),
                    ...(selectedOverallOffer
                        ? [
                              {
                                  branchWideOfferId: selectedOverallOffer.id,
                                  quantity: 1,
                                  currentPrice: 0,
                                  isBundle: true,
                              },
                          ]
                        : []),
                ],
            });
        } catch (error) {
            setCheckoutError(error instanceof Error ? error.message : "Unable to start this payment.");
            throw error;
        } finally {
            setIsSubmitting(false);
        }
    };

    const openPaymentPopup = () => {
        if (!hasCheckoutItems || isSubmitting) return;
        if (offline.isOffline && paymentMethod !== "CASH") {
            setCheckoutError("Only cash payments are available while offline.");
            setPaymentMethod("CASH");
            return;
        }
        navigate(`payment/${paymentMethod.toLowerCase()}`);
    };

    const { pathname } = useLocation();

    const handlePosShortcut = useEffectEvent((event: KeyboardEvent) => {
        if (pathname !== ROUTES.CASHIER.pointOfSale || event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }

        const target = event.target;
        if (
            target instanceof HTMLElement &&
            (target.isContentEditable ||
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement ||
                target instanceof HTMLSelectElement)
        ) {
            return;
        }

        const matchedKey = event.code.match(/^(?:Digit|Numpad)([0-9])$/);
        if (!matchedKey) return;

        const digit = matchedKey[1];
        const sideActions: Record<string, () => void> = {
            "1": () => navigate("quantity"),
            "2": () => navigate("search"),
            "3": () => navigate("discount"),
            "4": () => navigate("checkprice"),
            "5": () => setIsRetail((current) => !current),
            "6": () => navigate("reprint"),
            "7": () => navigate("suspended"),
            "8": () => navigate("cashout"),
            "9": () => navigate("overall"),
        };
        const bottomActions: Record<string, () => void> = {
            "1": () => setPaymentMethod("CASH"),
            "2": () => {
                if (offline.isOffline) {
                    setCheckoutError("Only cash payments are available while offline.");
                    return;
                }
                setPaymentMethod("ECASH");
            },
            "3": () => {
                if (offline.isOffline) {
                    setCheckoutError("Only cash payments are available while offline.");
                    return;
                }
                setPaymentMethod("CARD");
            },
            "4": suspendCurrentSale,
            "5": () => navigate("suspended"),
            "6": () => navigate("void"),
            "7": openPaymentPopup,
        };
        const action = event.shiftKey ? bottomActions[digit] : sideActions[digit];
        if (!action) return;

        event.preventDefault();
        action();
    });

    useEffect(() => {
        window.addEventListener("keydown", handlePosShortcut);
        return () => window.removeEventListener("keydown", handlePosShortcut);
    }, []);

    const buttonSize = "min-w-[100px] flex-1";
    const spacing = "p-2 gap-3 m-2";

    return (
        <PosProvider
            value={{
                cart,
                quantityProduct,
                subtotal,
                discount: appliedDiscount,
                seniorDiscountCustomer,
                searchInventory: searchPosInventory,
                addProduct,
                setQuantityProduct,
                setProductQuantity,
                setSeniorDiscountCustomer,
                suspendedSales,
                suspendCurrentSale,
                resumeSuspendedSale,
                voidProduct,
                voidCurrentSale,
                overallOfferOptions: applicableOverallOffers.map((offer) => ({
                    offer,
                    discountAmount: computeOverallDiscount(offer),
                })),
                selectedOverallOfferId,
                onSelectOverallOffer: (offerId) => setSelectedOverallOfferId(offerId),
                bundleOffers: applicableBundleOffers,
                bundleLines,
                addBundle,
                isRetail,
                getBundleTotals,
                getBundleUnitPrice,
            }}
        >
            <div className="flex min-h-[calc(100dvh-8rem)] flex-col">
                <section className={`flex min-h-0 flex-1 flex-col ${spacing}`}>
                    <div
                        className={`grid min-h-0 flex-1 w-full items-stretch gap-3 ${spacing} md:grid-cols-[minmax(0,1fr)_clamp(10rem,18vw,14rem)]`}
                    >
                        <div className="flex min-w-0 min-h-0 flex-col gap-2">
                            {/* Amount Due Display */}
                            <Card isGlass={false} dropShadow className="bg-off-white">
                                <Card.Body className="@container">
                                    <div className="grid min-w-0 gap-x-6 gap-y-3 md:grid-cols-[minmax(9rem,0.9fr)_minmax(0,1.1fr)] md:items-center lg:grid-cols-1 lg:items-stretch">
                                        <div className="flex min-w-0 flex-col gap-y-1">
                                            <Text
                                                className="w-full min-w-0 [&>p]:text-[clamp(0.75rem,2.5cqi,1.375rem)]! [&>p]:whitespace-normal [&>p]:wrap-break-word"
                                                variant="crimson"
                                                weight="bold"
                                                size="big"
                                            >
                                                TOTAL AMOUNT DUE
                                            </Text>
                                            <Text
                                                className="min-w-0 [&>p]:text-[clamp(1.125rem,4cqi,2.25rem)]! [&>p]:whitespace-nowrap"
                                                variant="crimson"
                                                weight="extraBold"
                                                size="large"
                                            >
                                                {formatCurrency(total)}
                                            </Text>
                                        </div>
                                        <div className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-1 xl:grid-cols-4">
                                            <Text
                                                className="min-w-0 [&>p]:wrap-break-word"
                                                variant="crimson"
                                                weight="medium"
                                                size="normal"
                                            >
                                                Transaction #:{" "}
                                                {lastTransactionId === null
                                                    ? "Not saved"
                                                    : formatTransactionId(lastTransactionId)}
                                            </Text>
                                            <Text
                                                className="min-w-0 [&>p]:wrap-break-word"
                                                variant="crimson"
                                                weight="medium"
                                                size="small"
                                            >
                                                Discount: {formatCurrency(overallDiscount + appliedDiscount)}
                                            </Text>
                                            <Text
                                                className="min-w-0 [&>p]:wrap-break-word"
                                                variant="crimson"
                                                weight="medium"
                                                size="small"
                                            >
                                                VAT 12%: {formatCurrency(vatAmount)}
                                            </Text>
                                            <Text
                                                className="min-w-0 [&>p]:wrap-break-word"
                                                variant="crimson"
                                                weight="medium"
                                                size="small"
                                            >
                                                Items: {itemCount}
                                            </Text>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* transactions table */}
                            <div className="min-h-0 max-h-[48vh] flex-[2.3]">
                                <Table rounded shadow pagination={{ maxItems: 10 }}>
                                    <Table.Row borderedBottom>
                                        <Table.Header textVariant="cream" text="Quantity" />
                                        <Table.Header textVariant="cream" text="Description" />
                                        <Table.Header textVariant="cream" text="Price" />
                                        <Table.Header textVariant="cream" text="Promo Price" />
                                        <Table.Header textVariant="cream" text="Amount" />
                                    </Table.Row>
                                    {cart.map((line) => (
                                        <Table.Row key={line.product.id}>
                                            <Table.Data>
                                                <div className="flex flex-row items-center justify-center gap-[10%]">
                                                    {/*TODO: Change the quantity buttons and add yung basta pwede maedit yung number yeah*/}
                                                    <Button
                                                        size="smallest"
                                                        variant="grey"
                                                        leftIcon={Remove}
                                                        aria-label={`Remove one ${line.product.productName}`}
                                                        onClick={() => changeQuantity(line.product.id, -1)}
                                                    />
                                                    {line.quantity}
                                                    <Button
                                                        size="smallest"
                                                        leftIcon={Add}
                                                        aria-label={`Add one ${line.product.productName}`}
                                                        onClick={() => changeQuantity(line.product.id, 1)}
                                                    />
                                                </div>
                                            </Table.Data>
                                            <Table.Data>
                                                <button
                                                    type="button"
                                                    className="text-brown underline-offset-2 hover:underline"
                                                    onClick={() => openQuantityPopup(line.product)}
                                                >
                                                    {line.product.productName}
                                                </button>
                                            </Table.Data>
                                            <Table.Data
                                                text={formatCurrency(getBasePrice(line.product))}
                                                className="cursor-pointer"
                                                onClick={() => openQuantityPopup(line.product)}
                                            />
                                            <Table.Data
                                                text={
                                                    selectedOverallOffer
                                                        ? formatCurrency(getEffectiveUnitPrice(line.product))
                                                        : "—"
                                                }
                                                className="cursor-pointer"
                                                onClick={() => openQuantityPopup(line.product)}
                                            />
                                            <Table.Data
                                                text={formatCurrency(
                                                    getEffectiveUnitPrice(line.product) * line.quantity
                                                )}
                                                className="cursor-pointer"
                                                onClick={() => openQuantityPopup(line.product)}
                                            />
                                        </Table.Row>
                                    ))}
                                    {bundleLines.map((line) => (
                                        <Table.Row key={`bundle-${line.offer.id}`}>
                                            <Table.Data>
                                                <div className="flex flex-row items-center justify-center gap-[10%]">
                                                    <Button
                                                        size="smallest"
                                                        variant="grey"
                                                        leftIcon={Remove}
                                                        aria-label={`Remove one bundle ${line.offer.offerName}`}
                                                        onClick={() => changeBundleQuantity(line.offer.id, -1)}
                                                    />
                                                    {line.quantity}
                                                    <Button
                                                        size="smallest"
                                                        leftIcon={Add}
                                                        aria-label={`Add one bundle ${line.offer.offerName}`}
                                                        onClick={() => changeBundleQuantity(line.offer.id, 1)}
                                                    />
                                                </div>
                                            </Table.Data>
                                            <Table.Data>
                                                <button type="button" className="text-brown">
                                                    Bundle: {line.offer.offerName}
                                                </button>
                                            </Table.Data>
                                            <Table.Data text={formatCurrency(getBundleBaseTotal(line.offer))} />
                                            <Table.Data text={formatCurrency(getBundleUnitPrice(line.offer))} />
                                            <Table.Data
                                                text={formatCurrency(getBundleUnitPrice(line.offer) * line.quantity)}
                                            />
                                        </Table.Row>
                                    ))}
                                </Table>
                            </div>

                            {/* Actions panel */}
                            <Card className="flex min-h-fit flex-1 flex-col items-center justify-center px-4 py-4 md:px-6 xl:px-8">
                                <Card.Body className="flex w-full flex-col gap-4 xl:flex-row xl:justify-between">
                                    <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2">
                                        <div className="flex flex-row w-full items-center justify-center gap-2">
                                            <div className="bg-brown h-[2px] w-full flex-1"></div>
                                            <Text className="text-center" variant="crimson" size="medium" weight="bold">
                                                SELECT MODE OF PAYMENT
                                            </Text>
                                            <div className="bg-brown h-[2px] w-full flex-1"></div>
                                        </div>

                                        <div className="flex w-full flex-wrap items-center justify-center gap-2">
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant={paymentMethod === "CASH" ? "main" : "transparent"}
                                                size="medium"
                                                onClick={() => setPaymentMethod("CASH")}
                                            >
                                                <HotkeyLabel label="Cash" shortcut="Shift+1" />
                                            </Button>
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant={paymentMethod === "ECASH" ? "main" : "transparent"}
                                                size="medium"
                                                onClick={() => {
                                                    if (offline.isOffline) {
                                                        setCheckoutError(
                                                            "Only cash payments are available while offline."
                                                        );
                                                        return;
                                                    }
                                                    setPaymentMethod("ECASH");
                                                }}
                                                disabled={offline.isOffline}
                                            >
                                                <HotkeyLabel label="E-Cash" shortcut="Shift+2" />
                                            </Button>
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant={paymentMethod === "CARD" ? "main" : "transparent"}
                                                size="medium"
                                                onClick={() => {
                                                    if (offline.isOffline) {
                                                        setCheckoutError(
                                                            "Only cash payments are available while offline."
                                                        );
                                                        return;
                                                    }
                                                    setPaymentMethod("CARD");
                                                }}
                                                disabled={offline.isOffline}
                                            >
                                                <HotkeyLabel label="Card" shortcut="Shift+3" />
                                            </Button>
                                        </div>
                                        {offline.isOffline && (
                                            <Text size="small" variant="crimson" align="center" role="status">
                                                Offline mode: only CASH is available. Sales will be queued for sync.
                                            </Text>
                                        )}
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2">
                                        <div className="flex flex-row w-full items-center justify-center gap-2">
                                            <div className="bg-brown h-[2px] w-full flex-1"></div>
                                            <Text className="text-center" variant="crimson" size="medium" weight="bold">
                                                Transaction Actions
                                            </Text>
                                            <div className="bg-brown h-[2px] w-full flex-1"></div>
                                        </div>
                                        <div className="flex w-full flex-wrap items-center justify-center gap-2">
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant="transparent"
                                                size="medium"
                                                onClick={suspendCurrentSale}
                                                disabled={!hasCheckoutItems}
                                            >
                                                <HotkeyLabel label="Suspend" shortcut="Shift+4" />
                                            </Button>
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant="transparent"
                                                size="medium"
                                                onClick={() => navigate("suspended")}
                                            >
                                                <HotkeyLabel label="Resume" shortcut="Shift+5" />
                                            </Button>
                                            <Button
                                                className={`${buttonSize} [&>div]:w-full`}
                                                variant="transparent"
                                                size="medium"
                                                onClick={() => navigate("void")}
                                                disabled={!hasCheckoutItems}
                                            >
                                                <HotkeyLabel label="Void" shortcut="Shift+6" />
                                            </Button>
                                        </div>
                                    </div>
                                </Card.Body>
                                <div className="w-full mb-3">
                                    {checkoutError && (
                                        <Text className="mb-2" variant="crimson" role="alert">
                                            {checkoutError}
                                        </Text>
                                    )}
                                    {checkoutNotice && (
                                        <Text className="mb-2" variant="brown" role="status">
                                            {checkoutNotice}
                                        </Text>
                                    )}
                                    <Button
                                        className="w-full! [&>div]:w-full"
                                        variant="main"
                                        size="medium"
                                        onClick={openPaymentPopup}
                                        disabled={!hasCheckoutItems || isSubmitting}
                                    >
                                        <HotkeyLabel
                                            label={isSubmitting ? "Processing..." : "Pay"}
                                            shortcut="Shift+7"
                                        />
                                    </Button>
                                </div>
                            </Card>
                        </div>
                        <SideBar isRetail={isRetail} onToggleRetail={() => setIsRetail((current) => !current)} />
                    </div>
                </section>

                {
                    // Displays all global and page popups
                    <Outlet
                        context={{
                            amountDue: total,
                            transactionNumber: lastTransactionId ?? 0,
                            completePayment,
                            startGatewayPayment,
                        }}
                    />
                }
            </div>
        </PosProvider>
    );
}

export default Cashier_PointOfSale;
