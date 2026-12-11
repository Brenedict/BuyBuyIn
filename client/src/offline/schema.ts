export const LOCAL_SCHEMA_SQL = `
PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    base_price REAL NOT NULL,
    shelf_price REAL NOT NULL,
    business_id INTEGER,
    supplier_id INTEGER
);

CREATE TABLE IF NOT EXISTS branch_inventory_items (
    id INTEGER PRIMARY KEY,
    quantity INTEGER NOT NULL,
    reorder_threshold INTEGER NOT NULL,
    branch_id INTEGER,
    product_id INTEGER
);

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY,
    category_name TEXT NOT NULL,
    business_id INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS product_categories (
    category_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    PRIMARY KEY (category_id, product_id)
);

CREATE TABLE IF NOT EXISTS branch_wide_offers (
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
);

CREATE TABLE IF NOT EXISTS branch_wide_offer_products (
    branch_wide_offer_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    unit_discount_value REAL NOT NULL,
    required_quantity INTEGER NOT NULL,
    discount_type TEXT NOT NULL,
    PRIMARY KEY (branch_wide_offer_id, product_id)
);

CREATE TABLE IF NOT EXISTS outbox_transactions (
    id TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    error_message TEXT,
    server_transaction_id INTEGER
);

CREATE INDEX IF NOT EXISTS idx_outbox_status ON outbox_transactions(status);
CREATE INDEX IF NOT EXISTS idx_branch_inventory_product ON branch_inventory_items(product_id);
`;

export const SNAPSHOT_TABLES = [
    "branch_wide_offer_products",
    "branch_wide_offers",
    "product_categories",
    "categories",
    "branch_inventory_items",
    "products",
    "meta",
] as const;
