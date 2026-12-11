import type { BranchInventoryProduct } from "@buybuyin/shared/schema/branchInventory";
import type {
    BranchWideOfferEntry,
    BranchWideOfferStatusType,
    BranchWideOfferTypeType,
} from "@buybuyin/shared/schema/branchWideOffer";
import type { CatalogueCategory, CatalogueSupplier } from "@buybuyin/shared/schema/product";
import { getDb } from "./db";
import type { LocalPosInventoryItem } from "./types";

type ProductRow = {
    id: number;
    product_name: string;
    base_price: number;
    shelf_price: number;
    business_id: number | null;
    supplier_id: number | null;
};

type InventoryRow = {
    id: number;
    quantity: number;
    reorder_threshold: number;
    branch_id: number | null;
    product_id: number | null;
};

type CategoryRow = { id: number; category_name: string; business_id: number };
type ProductCategoryRow = { category_id: number; product_id: number };
type OfferRow = {
    id: number;
    offer_name: string;
    description: string;
    start_date: string;
    end_date: string;
    is_exclusive: number | boolean;
    offer_status: string;
    offer_type: string;
    discount_type: string | null;
    overall_discount_value: number | null;
    business_id: number | null;
    branch_offer_status: string;
};
type OfferProductRow = {
    branch_wide_offer_id: number;
    product_id: number;
    unit_discount_value: number;
    required_quantity: number;
    discount_type: "PERCENTAGE" | "FIXED_VALUE";
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

const getSku = (productId: number): string => `SKU-${String(productId).padStart(4, "0")}`;

const computeDiscountedPrice = (price: number, discountType: "PERCENTAGE" | "FIXED_VALUE", value: number): number => {
    const discounted = discountType === "FIXED_VALUE" ? price - value : price * (1 - value / 100);
    return Math.max(0, round2(discounted));
};

const isActiveOfferNow = (offer: OfferRow, now: Date): boolean => {
    if (offer.offer_status !== "ENABLED") return false;
    if (offer.branch_offer_status !== "ENABLED") return false;
    if (offer.offer_type !== "INDIVIDUAL") return false;

    const start = new Date(offer.start_date);
    const end = new Date(offer.end_date);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;

    return start <= now && now <= end;
};

type SnapshotTables = {
    products: ProductRow[];
    branchInventoryItems: InventoryRow[];
    categories: CategoryRow[];
    productCategories: ProductCategoryRow[];
    branchWideOffers: OfferRow[];
    branchWideOfferProducts: OfferProductRow[];
};

async function readSnapshotTables(): Promise<SnapshotTables> {
    const db = await getDb();

    if (db.kind === "sqlite") {
        return {
            products: db.selectObjects<ProductRow>("SELECT * FROM products"),
            branchInventoryItems: db.selectObjects<InventoryRow>("SELECT * FROM branch_inventory_items"),
            categories: db.selectObjects<CategoryRow>("SELECT * FROM categories"),
            productCategories: db.selectObjects<ProductCategoryRow>("SELECT * FROM product_categories"),
            branchWideOffers: db.selectObjects<OfferRow>("SELECT * FROM branch_wide_offers"),
            branchWideOfferProducts: db.selectObjects<OfferProductRow>("SELECT * FROM branch_wide_offer_products"),
        };
    }

    const [products, branchInventoryItems, categories, productCategories, branchWideOffers, branchWideOfferProducts] =
        await Promise.all([
            db.getAll<ProductRow>("products"),
            db.getAll<InventoryRow>("branch_inventory_items"),
            db.getAll<CategoryRow>("categories"),
            db.getAll<ProductCategoryRow>("product_categories"),
            db.getAll<OfferRow>("branch_wide_offers"),
            db.getAll<OfferProductRow>("branch_wide_offer_products"),
        ]);

    return { products, branchInventoryItems, categories, productCategories, branchWideOffers, branchWideOfferProducts };
}

function buildCategorySupplierMaps(tables: SnapshotTables) {
    const categoryById = new Map<number, CatalogueCategory>();
    for (const c of tables.categories) {
        categoryById.set(c.id, { id: c.id, categoryName: c.category_name });
    }

    const productCategoryByProductId = new Map<number, number>();
    for (const pc of tables.productCategories) {
        if (!productCategoryByProductId.has(pc.product_id)) {
            productCategoryByProductId.set(pc.product_id, pc.category_id);
        }
    }

    const getCategory = (productId: number): CatalogueCategory | null => {
        const categoryId = productCategoryByProductId.get(productId);
        if (categoryId === undefined) return null;
        return categoryById.get(categoryId) ?? null;
    };

    // Supplier names are not included in snapshot; keep null to stay honest.
    const getSupplier = (_supplierId: number | null): CatalogueSupplier | null => null;

    return { getCategory, getSupplier };
}

function buildActiveOfferMap(tables: SnapshotTables, now: Date) {
    const activeOffers = new Map(tables.branchWideOffers.map((offer) => [offer.id, offer]));
    const byProductId = new Map<number, OfferProductRow[]>();

    for (const row of tables.branchWideOfferProducts) {
        const offer = activeOffers.get(row.branch_wide_offer_id);
        if (!offer || !isActiveOfferNow(offer, now)) continue;

        const existing = byProductId.get(row.product_id) ?? [];
        existing.push(row);
        byProductId.set(row.product_id, existing);
    }

    return { byProductId, activeOffers };
}

function pickBetterActiveOffer(
    candidate: BranchInventoryProduct["activeOffer"],
    current: BranchInventoryProduct["activeOffer"]
): BranchInventoryProduct["activeOffer"] {
    if (!candidate) return current ?? null;
    if (!current) return candidate;
    if (candidate.discountedShelfPrice !== current.discountedShelfPrice) {
        return candidate.discountedShelfPrice < current.discountedShelfPrice ? candidate : current;
    }
    if (candidate.discountedBasePrice !== current.discountedBasePrice) {
        return candidate.discountedBasePrice < current.discountedBasePrice ? candidate : current;
    }
    if (candidate.offerId !== current.offerId) {
        return candidate.offerId < current.offerId ? candidate : current;
    }
    return current;
}

function toPosProduct(
    product: ProductRow,
    _tables: SnapshotTables,
    maps: ReturnType<typeof buildCategorySupplierMaps>,
    offerMaps: ReturnType<typeof buildActiveOfferMap>
): BranchInventoryProduct {
    const offerRows = offerMaps.byProductId.get(product.id) ?? [];
    let activeOffer: BranchInventoryProduct["activeOffer"] = null;

    for (const row of offerRows) {
        const offer = offerMaps.activeOffers.get(row.branch_wide_offer_id);
        if (!offer) continue;

        const candidate = {
            offerId: offer.id,
            offerName: offer.offer_name,
            discountType: row.discount_type,
            unitDiscountValue: row.unit_discount_value,
            requiredQuantity: row.required_quantity,
            discountedShelfPrice: computeDiscountedPrice(
                product.shelf_price,
                row.discount_type,
                row.unit_discount_value
            ),
            discountedBasePrice: computeDiscountedPrice(product.base_price, row.discount_type, row.unit_discount_value),
        };
        activeOffer = pickBetterActiveOffer(candidate, activeOffer);
    }

    return {
        id: product.id,
        productName: product.product_name,
        basePrice: product.base_price,
        shelfPrice: product.shelf_price,
        category: maps.getCategory(product.id),
        supplier: maps.getSupplier(product.supplier_id),
        sku: getSku(product.id),
        activeOffer,
    };
}

export async function getLocalPosInventory(search = ""): Promise<LocalPosInventoryItem[]> {
    const tables = await readSnapshotTables();
    const productsById = new Map(tables.products.map((p) => [p.id, p]));
    const maps = buildCategorySupplierMaps(tables);
    const offerMaps = buildActiveOfferMap(tables, new Date());
    const normalizedSearch = search.trim().toLowerCase();

    const items: LocalPosInventoryItem[] = [];

    for (const row of tables.branchInventoryItems) {
        if (row.product_id === null) continue;
        const product = productsById.get(row.product_id);
        if (!product) continue;

        const posProduct = toPosProduct(product, tables, maps, offerMaps);
        const skuLower = posProduct.sku.toLowerCase();
        const nameLower = posProduct.productName.toLowerCase();
        const idMatch = String(product.id) === normalizedSearch;

        if (normalizedSearch) {
            const matches = nameLower.includes(normalizedSearch) || skuLower.includes(normalizedSearch) || idMatch;
            if (!matches) continue;
        }

        items.push({
            inventoryId: row.id,
            quantity: row.quantity,
            reorderThreshold: row.reorder_threshold,
            branchId: row.branch_id,
            product: posProduct,
        });
    }

    return items.sort((a, b) => a.product.productName.localeCompare(b.product.productName));
}

export async function searchLocalPosProducts(search: string): Promise<BranchInventoryProduct[]> {
    const items = await getLocalPosInventory(search);
    return items.filter((item) => item.quantity > 0).map((item) => item.product);
}

export async function getLocalProductById(productId: number): Promise<BranchInventoryProduct | null> {
    const tables = await readSnapshotTables();
    const product = tables.products.find((p) => p.id === productId);
    if (!product) return null;
    const maps = buildCategorySupplierMaps(tables);
    const offerMaps = buildActiveOfferMap(tables, new Date());
    return toPosProduct(product, tables, maps, offerMaps);
}

export async function getLocalBranchWideOffers(): Promise<BranchWideOfferEntry[]> {
    const tables = await readSnapshotTables();
    const productsById = new Map(tables.products.map((p) => [p.id, p]));
    const productsByOfferId = new Map<number, OfferProductRow[]>();

    for (const row of tables.branchWideOfferProducts) {
        const existing = productsByOfferId.get(row.branch_wide_offer_id) ?? [];
        existing.push(row);
        productsByOfferId.set(row.branch_wide_offer_id, existing);
    }

    return tables.branchWideOffers.map((offer) => ({
        id: offer.id,
        offerName: offer.offer_name,
        description: offer.description,
        startDate: offer.start_date,
        endDate: offer.end_date,
        isExclusive: offer.is_exclusive === true || offer.is_exclusive === 1,
        offerStatus: offer.offer_status as BranchWideOfferStatusType,
        offerType: offer.offer_type as BranchWideOfferTypeType,
        discountType: (offer.discount_type ?? null) as BranchWideOfferEntry["discountType"],
        overallDiscountValue: offer.overall_discount_value,
        branches: [],
        products: (productsByOfferId.get(offer.id) ?? []).flatMap((row) => {
            const product = productsById.get(row.product_id);
            if (!product) return [];
            return [
                {
                    productId: row.product_id,
                    productName: product.product_name,
                    basePrice: product.base_price,
                    shelfPrice: product.shelf_price,
                    unitDiscountValue: row.unit_discount_value,
                    requiredQuantity: row.required_quantity,
                    discountType: row.discount_type,
                },
            ];
        }),
        myBranchStatus: offer.branch_offer_status === "DISABLED" ? "DISABLED" : "ENABLED",
    }));
}

export async function decrementLocalInventory(
    productQuantities: Array<{ productId: number; quantity: number }>
): Promise<void> {
    const db = await getDb();

    if (db.kind === "sqlite") {
        db.transaction(() => {
            for (const item of productQuantities) {
                db.run(
                    `UPDATE branch_inventory_items
                     SET quantity = MAX(0, quantity - ?)
                     WHERE product_id = ?`,
                    [item.quantity, item.productId]
                );
            }
        });
        return;
    }

    const rows = await db.getAll<InventoryRow>("branch_inventory_items");
    const byProductId = new Map<number, InventoryRow>();
    for (const row of rows) {
        if (row.product_id !== null) byProductId.set(row.product_id, row);
    }

    for (const item of productQuantities) {
        const row = byProductId.get(item.productId);
        if (!row) continue;
        await db.put("branch_inventory_items", {
            ...row,
            quantity: Math.max(0, row.quantity - item.quantity),
        });
    }
}

export async function hasLocalSnapshot(): Promise<boolean> {
    try {
        const db = await getDb();
        if (db.kind === "sqlite") {
            const rows = db.selectObjects<{ value: string }>(
                "SELECT value FROM meta WHERE key = 'generatedAt' LIMIT 1"
            );
            return rows.length > 0;
        }
        const meta = await db.get<{ key: string; value: string }>("meta", "generatedAt");
        return Boolean(meta?.value);
    } catch {
        return false;
    }
}
