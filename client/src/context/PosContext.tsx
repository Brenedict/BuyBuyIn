import { createContext, useContext } from "react";
import type { BranchInventoryProduct } from "@buybuyin/shared/schema/branchInventory";
import type { BranchWideOfferEntry } from "@buybuyin/shared/schema/branchWideOffer";

export type PosCartLine = { product: BranchInventoryProduct; quantity: number };
export type PosOverallOfferOption = { offer: BranchWideOfferEntry; discountAmount: number };
export type PosBundleLine = { offer: BranchWideOfferEntry; quantity: number };
export type PosBundleTotals = {
    totalRetail: number;
    totalWholesale: number;
    promoRetail: number;
    promoWholesale: number;
};
export type SeniorDiscountCustomer = { id: string; name: string };
export type SuspendedPosSale = {
    id: string;
    cart: PosCartLine[];
    bundleLines?: PosBundleLine[];
    selectedOverallOfferId?: number | null;
    seniorDiscountCustomer: SeniorDiscountCustomer | null;
    createdAt: string;
    amountDue: number;
};

export type PosContextValue = {
    cart: PosCartLine[];
    quantityProduct: BranchInventoryProduct | null;
    subtotal: number;
    discount: number;
    seniorDiscountCustomer: SeniorDiscountCustomer | null;
    searchInventory: (search: string) => Promise<BranchInventoryProduct[]>;
    addProduct: (product: BranchInventoryProduct) => void;
    setQuantityProduct: (product: BranchInventoryProduct | null) => void;
    setProductQuantity: (product: BranchInventoryProduct, quantity: number) => void;
    setSeniorDiscountCustomer: (customer: SeniorDiscountCustomer | null) => void;
    suspendedSales: SuspendedPosSale[];
    suspendCurrentSale: () => void;
    resumeSuspendedSale: (saleId: string) => void;
    voidProduct: (productId: number) => void;
    voidCurrentSale: () => void;
    overallOfferOptions: PosOverallOfferOption[];
    selectedOverallOfferId: number | null;
    onSelectOverallOffer: (offerId: number | null) => void;
    bundleOffers: BranchWideOfferEntry[];
    bundleLines: PosBundleLine[];
    addBundle: (offer: BranchWideOfferEntry) => void;
    isRetail: boolean;
    getBundleTotals: (offer: BranchWideOfferEntry) => PosBundleTotals;
    getBundleUnitPrice: (offer: BranchWideOfferEntry) => number;
};

const PosContext = createContext<PosContextValue | null>(null);

export const PosProvider = PosContext.Provider;

export const usePos = (): PosContextValue => {
    const context = useContext(PosContext);
    if (!context) throw new Error("POS popup must be rendered inside PosProvider");
    return context;
};
