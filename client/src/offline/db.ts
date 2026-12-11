import { LOCAL_SCHEMA_SQL } from "./schema";

export type SqliteDb = {
    kind: "sqlite";
    exec: (sql: string) => void;
    selectObjects: <T = Record<string, unknown>>(sql: string, bind?: unknown[]) => T[];
    run: (sql: string, bind?: unknown[]) => void;
    transaction: <T>(fn: () => T) => T;
};

type IdbStoreName =
    | "meta"
    | "products"
    | "branch_inventory_items"
    | "categories"
    | "product_categories"
    | "branch_wide_offers"
    | "branch_wide_offer_products"
    | "outbox_transactions";

export type IdbDb = {
    kind: "idb";
    getAll: <T = Record<string, unknown>>(store: IdbStoreName) => Promise<T[]>;
    get: <T = Record<string, unknown>>(store: IdbStoreName, key: IDBValidKey) => Promise<T | undefined>;
    put: (store: IdbStoreName, value: Record<string, unknown>) => Promise<void>;
    putMany: (store: IdbStoreName, values: Record<string, unknown>[]) => Promise<void>;
    clear: (store: IdbStoreName) => Promise<void>;
    delete: (store: IdbStoreName, key: IDBValidKey) => Promise<void>;
    clearStores: (stores: IdbStoreName[]) => Promise<void>;
};

export type OfflineDb = SqliteDb | IdbDb;

const IDB_NAME = "buybuyin-pos-offline";
const IDB_VERSION = 1;

let dbPromise: Promise<OfflineDb> | null = null;

function openIndexedDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB is not available"));
            return;
        }

        const request = indexedDB.open(IDB_NAME, IDB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            const ensure = (name: IdbStoreName, keyPath: string | string[]) => {
                if (!db.objectStoreNames.contains(name)) {
                    db.createObjectStore(name, { keyPath });
                }
            };

            ensure("meta", "key");
            ensure("products", "id");
            ensure("branch_inventory_items", "id");
            ensure("categories", "id");
            ensure("product_categories", ["category_id", "product_id"]);
            ensure("branch_wide_offers", "id");
            ensure("branch_wide_offer_products", ["branch_wide_offer_id", "product_id"]);
            ensure("outbox_transactions", "id");
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
    });
}

async function createIdbDb(): Promise<IdbDb> {
    const db = await openIndexedDb();

    const txStores = (stores: IdbStoreName[], mode: IDBTransactionMode) => {
        const tx = db.transaction(stores, mode);
        return { tx, stores: Object.fromEntries(stores.map((name) => [name, tx.objectStore(name)])) as Record<IdbStoreName, IDBObjectStore> };
    };

    const reqToPromise = <T>(req: IDBRequest<T>) =>
        new Promise<T>((resolve, reject) => {
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
        });

    const txDone = (tx: IDBTransaction) =>
        new Promise<void>((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
            tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
        });

    return {
        kind: "idb",
        async getAll<T = Record<string, unknown>>(store: IdbStoreName): Promise<T[]> {
            const { tx, stores } = txStores([store], "readonly");
            const result = await reqToPromise(stores[store].getAll() as IDBRequest<T[]>);
            await txDone(tx);
            return result;
        },
        async get<T = Record<string, unknown>>(store: IdbStoreName, key: IDBValidKey): Promise<T | undefined> {
            const { tx, stores } = txStores([store], "readonly");
            const result = await reqToPromise(stores[store].get(key) as IDBRequest<T | undefined>);
            await txDone(tx);
            return result;
        },
        async put(store: IdbStoreName, value: Record<string, unknown>): Promise<void> {
            const { tx, stores } = txStores([store], "readwrite");
            stores[store].put(value);
            await txDone(tx);
        },
        async putMany(store: IdbStoreName, values: Record<string, unknown>[]): Promise<void> {
            if (values.length === 0) return;
            const { tx, stores } = txStores([store], "readwrite");
            for (const value of values) {
                stores[store].put(value);
            }
            await txDone(tx);
        },
        async clear(store: IdbStoreName): Promise<void> {
            const { tx, stores } = txStores([store], "readwrite");
            stores[store].clear();
            await txDone(tx);
        },
        async delete(store: IdbStoreName, key: IDBValidKey): Promise<void> {
            const { tx, stores } = txStores([store], "readwrite");
            stores[store].delete(key);
            await txDone(tx);
        },
        async clearStores(storesToClear: IdbStoreName[]): Promise<void> {
            if (storesToClear.length === 0) return;
            const { tx, stores } = txStores(storesToClear, "readwrite");
            for (const name of storesToClear) {
                stores[name].clear();
            }
            await txDone(tx);
        },
    };
}

async function createSqliteDb(): Promise<SqliteDb> {
    const sqlite3InitModule = (await import("@sqlite.org/sqlite-wasm")).default as any;
    const sqlite3 = await sqlite3InitModule({
        print: () => undefined,
        printErr: (...args: unknown[]) => console.error("[sqlite-wasm]", ...args),
    });

    if (!("opfs" in sqlite3) || !sqlite3.oo1?.OpfsDb) {
        throw new Error("sqlite-wasm OPFS VFS unavailable");
    }

    const ooDb = new sqlite3.oo1.OpfsDb("/buybuyin-pos.sqlite3");
    ooDb.exec(LOCAL_SCHEMA_SQL);

    return {
        kind: "sqlite",
        exec(sql: string) {
            ooDb.exec(sql);
        },
        selectObjects<T = Record<string, unknown>>(sql: string, bind?: unknown[]): T[] {
            return ooDb.selectObjects(sql, bind) as T[];
        },
        run(sql: string, bind?: unknown[]) {
            ooDb.exec({ sql, bind });
        },
        transaction<T>(fn: () => T): T {
            ooDb.exec("BEGIN");
            try {
                const result = fn();
                ooDb.exec("COMMIT");
                return result;
            } catch (err) {
                try {
                    ooDb.exec("ROLLBACK");
                } catch {
                    // ignore rollback failure
                }
                throw err;
            }
        },
    };
}

export async function getDb(): Promise<OfflineDb> {
    if (!dbPromise) {
        dbPromise = (async () => {
            try {
                return await createSqliteDb();
            } catch (err) {
                console.warn("[offline-db] sqlite-wasm OPFS unavailable, using IndexedDB fallback", err);
                return await createIdbDb();
            }
        })().catch((err) => {
            dbPromise = null;
            throw err;
        });
    }

    return dbPromise;
}

export async function resetDbForTests(): Promise<void> {
    dbPromise = null;
}
