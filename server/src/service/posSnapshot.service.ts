// General Imports
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// BuyBuyin Shared Imports
import { OfferStatusType } from "@buybuyin/shared/prisma/enums";

// Config
import prisma from "../config/prisma.config";

type SnapshotPrisma = typeof prisma;

export type PosSnapshotData = {
    schemaVersion: number;
    generatedAt: string;
    branch: {
        id: number;
        location: string;
        businessId: number | null;
        businessName: string | null;
    };
    products: Array<{
        id: number;
        productName: string;
        basePrice: number;
        shelfPrice: number;
        businessId: number | null;
        supplierId: number | null;
    }>;
    branchInventoryItems: Array<{
        id: number;
        quantity: number;
        reorderThreshold: number;
        branchId: number | null;
        productId: number | null;
    }>;
    categories: Array<{
        id: number;
        categoryName: string;
        businessId: number;
    }>;
    productCategories: Array<{
        categoryId: number;
        productId: number;
    }>;
    branchWideOffers: Array<{
        id: number;
        offerName: string;
        description: string;
        startDate: string;
        endDate: string;
        isExclusive: boolean;
        offerStatus: string;
        offerType: string;
        discountType: string | null;
        overallDiscountValue: number | null;
        businessId: number | null;
        branchOfferStatus: string;
    }>;
    branchWideOfferProducts: Array<{
        branchWideOfferId: number;
        productId: number;
        unitDiscountValue: number;
        requiredQuantity: number;
        discountType: string;
    }>;
};

function toIso(value: Date): string {
    return value.toISOString();
}

function sqlString(value: string | null | undefined): string {
    if (value === null || value === undefined) return "NULL";
    return `'${value.replace(/'/g, "''")}'`;
}

function sqlNumber(value: number | null | undefined): string {
    if (value === null || value === undefined) return "NULL";
    if (!Number.isFinite(value)) return "NULL";
    return String(value);
}

function sqlBool(value: boolean): string {
    return value ? "1" : "0";
}

export async function getPosSnapshotData(
    db: SnapshotPrisma,
    params: { businessId: number; branchId: number }
): Promise<PosSnapshotData> {
    const { businessId, branchId } = params;

    const branch = await db.branch.findFirst({
        where: { id: branchId, businessId },
        select: {
            id: true,
            location: true,
            businessId: true,
            business: { select: { name: true } },
        },
    });

    if (!branch) {
        throw new Error("Branch not found for this business");
    }

    const [products, branchInventoryItems, categories, productCategories, offerBranches] = await Promise.all([
        db.product.findMany({
            where: { businessId },
            select: {
                id: true,
                productName: true,
                basePrice: true,
                shelfPrice: true,
                businessId: true,
                supplierId: true,
            },
            orderBy: { id: "asc" },
        }),
        db.branchInventoryItem.findMany({
            where: { branchId },
            select: {
                id: true,
                quantity: true,
                reorderThreshold: true,
                branchId: true,
                productId: true,
            },
            orderBy: { id: "asc" },
        }),
        db.category.findMany({
            where: { businessId },
            select: { id: true, categoryName: true, businessId: true },
            orderBy: { id: "asc" },
        }),
        db.productCategory.findMany({
            where: { product: { businessId } },
            select: { categoryId: true, productId: true },
            orderBy: [{ categoryId: "asc" }, { productId: "asc" }],
        }),
        db.branchWideOfferBranch.findMany({
            where: {
                branchId,
                branchOfferStatus: OfferStatusType.ENABLED,
                branchWideOffer: {
                    businessId,
                    offerStatus: OfferStatusType.ENABLED,
                },
            },
            select: {
                branchOfferStatus: true,
                branchWideOffer: {
                    select: {
                        id: true,
                        offerName: true,
                        description: true,
                        startDate: true,
                        endDate: true,
                        isExclusive: true,
                        offerStatus: true,
                        offerType: true,
                        discountType: true,
                        overallDiscountValue: true,
                        businessId: true,
                        branchWideOfferProducts: {
                            select: {
                                branchWideOfferId: true,
                                productId: true,
                                unitDiscountValue: true,
                                requiredQuantity: true,
                                discountType: true,
                            },
                        },
                    },
                },
            },
            orderBy: { branchWideOfferId: "asc" },
        }),
    ]);

    const branchWideOffers = offerBranches.map((row) => ({
        id: row.branchWideOffer.id,
        offerName: row.branchWideOffer.offerName,
        description: row.branchWideOffer.description,
        startDate: toIso(row.branchWideOffer.startDate),
        endDate: toIso(row.branchWideOffer.endDate),
        isExclusive: row.branchWideOffer.isExclusive,
        offerStatus: row.branchWideOffer.offerStatus,
        offerType: row.branchWideOffer.offerType,
        discountType: row.branchWideOffer.discountType,
        overallDiscountValue: row.branchWideOffer.overallDiscountValue,
        businessId: row.branchWideOffer.businessId,
        branchOfferStatus: row.branchOfferStatus,
    }));

    const branchWideOfferProducts = offerBranches.flatMap((row) =>
        row.branchWideOffer.branchWideOfferProducts.map((p) => ({
            branchWideOfferId: p.branchWideOfferId,
            productId: p.productId,
            unitDiscountValue: p.unitDiscountValue,
            requiredQuantity: p.requiredQuantity,
            discountType: p.discountType,
        }))
    );

    return {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        branch: {
            id: branch.id,
            location: branch.location,
            businessId: branch.businessId,
            businessName: branch.business?.name ?? null,
        },
        products,
        branchInventoryItems,
        categories,
        productCategories,
        branchWideOffers,
        branchWideOfferProducts,
    };
}

export function buildSqliteSql(snapshot: PosSnapshotData): string {
    const lines: string[] = [];
    lines.push("PRAGMA foreign_keys = OFF;");
    lines.push("BEGIN TRANSACTION;");
    lines.push("DROP TABLE IF EXISTS meta;");
    lines.push("DROP TABLE IF EXISTS branch_wide_offer_products;");
    lines.push("DROP TABLE IF EXISTS branch_wide_offers;");
    lines.push("DROP TABLE IF EXISTS product_categories;");
    lines.push("DROP TABLE IF EXISTS categories;");
    lines.push("DROP TABLE IF EXISTS branch_inventory_items;");
    lines.push("DROP TABLE IF EXISTS products;");
    lines.push("DROP TABLE IF EXISTS branch;");

    lines.push(`CREATE TABLE meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);`);
    lines.push(`CREATE TABLE branch (
    id INTEGER PRIMARY KEY,
    location TEXT NOT NULL,
    business_id INTEGER,
    business_name TEXT
);`);
    lines.push(`CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    base_price REAL NOT NULL,
    shelf_price REAL NOT NULL,
    business_id INTEGER,
    supplier_id INTEGER
);`);
    lines.push(`CREATE TABLE branch_inventory_items (
    id INTEGER PRIMARY KEY,
    quantity INTEGER NOT NULL,
    reorder_threshold INTEGER NOT NULL,
    branch_id INTEGER,
    product_id INTEGER
);`);
    lines.push(`CREATE TABLE categories (
    id INTEGER PRIMARY KEY,
    category_name TEXT NOT NULL,
    business_id INTEGER NOT NULL
);`);
    lines.push(`CREATE TABLE product_categories (
    category_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    PRIMARY KEY (category_id, product_id)
);`);
    lines.push(`CREATE TABLE branch_wide_offers (
    id INTEGER PRIMARY KEY,
    offer_name TEXT NOT NULL,
    description TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    is_exclusive INTEGER NOT NULL,
    offer_status TEXT NOT NULL,
    offer_type TEXT NOT NULL,
    discount_type TEXT,
    overall_discount_value REAL,
    business_id INTEGER,
    branch_offer_status TEXT NOT NULL
);`);
    lines.push(`CREATE TABLE branch_wide_offer_products (
    branch_wide_offer_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    unit_discount_value REAL NOT NULL,
    required_quantity INTEGER NOT NULL,
    discount_type TEXT NOT NULL,
    PRIMARY KEY (branch_wide_offer_id, product_id)
);`);

    lines.push(
        `INSERT INTO meta (key, value) VALUES ('schemaVersion', ${sqlString(String(snapshot.schemaVersion))});`
    );
    lines.push(`INSERT INTO meta (key, value) VALUES ('generatedAt', ${sqlString(snapshot.generatedAt)});`);
    lines.push(`INSERT INTO meta (key, value) VALUES ('branchId', ${sqlString(String(snapshot.branch.id))});`);

    lines.push(
        `INSERT INTO branch (id, location, business_id, business_name) VALUES (${sqlNumber(snapshot.branch.id)}, ${sqlString(snapshot.branch.location)}, ${sqlNumber(snapshot.branch.businessId)}, ${sqlString(snapshot.branch.businessName)});`
    );

    for (const p of snapshot.products) {
        lines.push(
            `INSERT INTO products (id, product_name, base_price, shelf_price, business_id, supplier_id) VALUES (${sqlNumber(p.id)}, ${sqlString(p.productName)}, ${sqlNumber(p.basePrice)}, ${sqlNumber(p.shelfPrice)}, ${sqlNumber(p.businessId)}, ${sqlNumber(p.supplierId)});`
        );
    }

    for (const i of snapshot.branchInventoryItems) {
        lines.push(
            `INSERT INTO branch_inventory_items (id, quantity, reorder_threshold, branch_id, product_id) VALUES (${sqlNumber(i.id)}, ${sqlNumber(i.quantity)}, ${sqlNumber(i.reorderThreshold)}, ${sqlNumber(i.branchId)}, ${sqlNumber(i.productId)});`
        );
    }

    for (const c of snapshot.categories) {
        lines.push(
            `INSERT INTO categories (id, category_name, business_id) VALUES (${sqlNumber(c.id)}, ${sqlString(c.categoryName)}, ${sqlNumber(c.businessId)});`
        );
    }

    for (const pc of snapshot.productCategories) {
        lines.push(
            `INSERT INTO product_categories (category_id, product_id) VALUES (${sqlNumber(pc.categoryId)}, ${sqlNumber(pc.productId)});`
        );
    }

    for (const o of snapshot.branchWideOffers) {
        lines.push(
            `INSERT INTO branch_wide_offers (id, offer_name, description, start_date, end_date, is_exclusive, offer_status, offer_type, discount_type, overall_discount_value, business_id, branch_offer_status) VALUES (${sqlNumber(o.id)}, ${sqlString(o.offerName)}, ${sqlString(o.description)}, ${sqlString(o.startDate)}, ${sqlString(o.endDate)}, ${sqlBool(o.isExclusive)}, ${sqlString(o.offerStatus)}, ${sqlString(o.offerType)}, ${sqlString(o.discountType)}, ${sqlNumber(o.overallDiscountValue)}, ${sqlNumber(o.businessId)}, ${sqlString(o.branchOfferStatus)});`
        );
    }

    for (const op of snapshot.branchWideOfferProducts) {
        lines.push(
            `INSERT INTO branch_wide_offer_products (branch_wide_offer_id, product_id, unit_discount_value, required_quantity, discount_type) VALUES (${sqlNumber(op.branchWideOfferId)}, ${sqlNumber(op.productId)}, ${sqlNumber(op.unitDiscountValue)}, ${sqlNumber(op.requiredQuantity)}, ${sqlString(op.discountType)});`
        );
    }

    lines.push("COMMIT;");
    lines.push("");
    return lines.join("\n");
}

export async function buildSqliteSnapshotFile(snapshot: PosSnapshotData): Promise<Buffer> {
    // Use better-sqlite3 (native, available in this workspace) to produce a real .sqlite file.
    const Database = (await import("better-sqlite3")).default;
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "buybuyin-pos-snapshot-"));
    const dbPath = path.join(tmpDir, `snapshot-branch-${snapshot.branch.id}.sqlite`);

    const db = new Database(dbPath);
    try {
        db.pragma("journal_mode = DELETE");
        db.exec("BEGIN TRANSACTION;");
        db.exec(`
            CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
            CREATE TABLE branch (id INTEGER PRIMARY KEY, location TEXT NOT NULL, business_id INTEGER, business_name TEXT);
            CREATE TABLE products (id INTEGER PRIMARY KEY, product_name TEXT NOT NULL, base_price REAL NOT NULL, shelf_price REAL NOT NULL, business_id INTEGER, supplier_id INTEGER);
            CREATE TABLE branch_inventory_items (id INTEGER PRIMARY KEY, quantity INTEGER NOT NULL, reorder_threshold INTEGER NOT NULL, branch_id INTEGER, product_id INTEGER);
            CREATE TABLE categories (id INTEGER PRIMARY KEY, category_name TEXT NOT NULL, business_id INTEGER NOT NULL);
            CREATE TABLE product_categories (category_id INTEGER NOT NULL, product_id INTEGER NOT NULL, PRIMARY KEY (category_id, product_id));
            CREATE TABLE branch_wide_offers (id INTEGER PRIMARY KEY, offer_name TEXT NOT NULL, description TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, is_exclusive INTEGER NOT NULL, offer_status TEXT NOT NULL, offer_type TEXT NOT NULL, discount_type TEXT, overall_discount_value REAL, business_id INTEGER, branch_offer_status TEXT NOT NULL);
            CREATE TABLE branch_wide_offer_products (branch_wide_offer_id INTEGER NOT NULL, product_id INTEGER NOT NULL, unit_discount_value REAL NOT NULL, required_quantity INTEGER NOT NULL, discount_type TEXT NOT NULL, PRIMARY KEY (branch_wide_offer_id, product_id));
        `);

        const insertMeta = db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)");
        insertMeta.run("schemaVersion", String(snapshot.schemaVersion));
        insertMeta.run("generatedAt", snapshot.generatedAt);
        insertMeta.run("branchId", String(snapshot.branch.id));

        db.prepare(
            "INSERT INTO branch (id, location, business_id, business_name) VALUES (?, ?, ?, ?)"
        ).run(snapshot.branch.id, snapshot.branch.location, snapshot.branch.businessId, snapshot.branch.businessName);

        const insertProduct = db.prepare(
            "INSERT INTO products (id, product_name, base_price, shelf_price, business_id, supplier_id) VALUES (?, ?, ?, ?, ?, ?)"
        );
        for (const p of snapshot.products) {
            insertProduct.run(p.id, p.productName, p.basePrice, p.shelfPrice, p.businessId, p.supplierId);
        }

        const insertInv = db.prepare(
            "INSERT INTO branch_inventory_items (id, quantity, reorder_threshold, branch_id, product_id) VALUES (?, ?, ?, ?, ?)"
        );
        for (const i of snapshot.branchInventoryItems) {
            insertInv.run(i.id, i.quantity, i.reorderThreshold, i.branchId, i.productId);
        }

        const insertCat = db.prepare(
            "INSERT INTO categories (id, category_name, business_id) VALUES (?, ?, ?)"
        );
        for (const c of snapshot.categories) {
            insertCat.run(c.id, c.categoryName, c.businessId);
        }

        const insertPc = db.prepare(
            "INSERT INTO product_categories (category_id, product_id) VALUES (?, ?)"
        );
        for (const pc of snapshot.productCategories) {
            insertPc.run(pc.categoryId, pc.productId);
        }

        const insertOffer = db.prepare(
            "INSERT INTO branch_wide_offers (id, offer_name, description, start_date, end_date, is_exclusive, offer_status, offer_type, discount_type, overall_discount_value, business_id, branch_offer_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        for (const o of snapshot.branchWideOffers) {
            insertOffer.run(
                o.id,
                o.offerName,
                o.description,
                o.startDate,
                o.endDate,
                o.isExclusive ? 1 : 0,
                o.offerStatus,
                o.offerType,
                o.discountType,
                o.overallDiscountValue,
                o.businessId,
                o.branchOfferStatus
            );
        }

        const insertOp = db.prepare(
            "INSERT INTO branch_wide_offer_products (branch_wide_offer_id, product_id, unit_discount_value, required_quantity, discount_type) VALUES (?, ?, ?, ?, ?)"
        );
        for (const op of snapshot.branchWideOfferProducts) {
            insertOp.run(op.branchWideOfferId, op.productId, op.unitDiscountValue, op.requiredQuantity, op.discountType);
        }

        db.exec("COMMIT;");
    } finally {
        db.close();
    }

    const buffer = fs.readFileSync(dbPath);
    try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
        // ignore cleanup errors
    }
    return buffer;
}

export default {
    getPosSnapshotData,
    buildSqliteSql,
    buildSqliteSnapshotFile,
};
