// BuyBuyin Shared Imports
import {
    AccountStatusType,
    DiscountType,
    OfferStatusType,
    OfferType,
    PaymentMethodType,
    TransactionStatusType,
    UserRoleType,
} from "@buybuyin/shared/prisma/enums";

// Services
import { priceItems, type PricingItem } from "../src/service/transactionPricing.service";

import prisma from "../src/config/prisma.config";
import HashUtil from "../src/utils/hash.util";

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ----------------------------- JSON TYPES ------------------------------------------------

type BasePlanSeed = {
    packageType: string;
    packageName: string;
    description: string;
    numberBranches: number;
    baseCost: number;
    additionalBranchCost: number;
    duration: number;
    hqAdminAccountLimit: number;
    branchManagerAccountLimit: number;
    cashierAccountLimit: number;
};

type SubscriptionSeed = {
    planPackageType: string;
    additionalBranches: number;
    dateApplied: string; // "now" or ISO string
    autoRenew: boolean;
};

type PaymentMethodSeed = {
    cardHolderName: string;
    cardLast4: string;
    expirationDate: string;
    billingEmail: string;
    isDefault: boolean;
};

type BusinessSeed = {
    key: string;
    name: string;
    location: string;
    subscription: SubscriptionSeed;
    paymentMethod: PaymentMethodSeed;
};

type BusinessesFile = Record<string, BusinessSeed>;

type BranchSeed = {
    key: string;
    businessKey: string;
    location: string;
    accountLimit: number;
};

type SupplierSeed = {
    businessKey: string;
    supplierName: string;
    contactPerson: string;
    email: string;
    contactNumber: string;
    address: string;
};

type CategorySeed = {
    businessKey: string;
    categoryName: string;
};

type ProductSeed = {
    businessKey: string;
    productName: string;
    categoryName: string;
    supplierName: string;
    basePrice: number;
    shelfPrice: number;
};

type InventorySeed = {
    branchKey: string;
    productName: string;
    quantity: number;
    reorderThreshold: number;
};

type UserSeed = {
    email: string;
    firstName: string;
    lastName: string;
    role: UserRoleType;
    businessKey: string | null;
    branchKey: string | null;
    accountStatus: AccountStatusType;
    resetToken: string | null;
    resetTokenExpiresAt: string | null;
};

type OfferProductSeed = {
    productName: string;
    unitDiscountValue: number;
    requiredQuantity: number;
    discountType: DiscountType;
};

type OfferSeed = {
    key: string;
    businessKey: string;
    offerName: string;
    description: string;
    offerType: OfferType;
    offerStatus: OfferStatusType;
    discountType: DiscountType | null;
    overallDiscountValue: number | null;
    isExclusive: boolean;
    startDaysAgo: number;
    endDaysFromNow: number;
    branchKeys: string[];
    products: OfferProductSeed[];
};

type TransactionItemSeed = {
    productName: string;
    quantity: number;
};

type TransactionSeed = {
    branchKey: string;
    cashierEmail: string;
    items: TransactionItemSeed[];
    daysAgo: number;
    paymentMethod: PaymentMethodType;
    status: TransactionStatusType;
    withOverallOffer: boolean;
    overallOfferKey: string | null;
};

// ----------------------------- HELPERS ---------------------------------------------------

function loadJson<T>(fileName: string): T {
    const fullPath = path.join(__dirname, "seed", fileName);
    return JSON.parse(fs.readFileSync(fullPath, "utf-8")) as T;
}

function assertUnique(values: string[], label: string): void {
    const seen = new Set<string>();
    for (const value of values) {
        if (seen.has(value)) {
            throw new Error(`Seed validation failed: duplicate ${label} "${value}"`);
        }
        seen.add(value);
    }
}

function requireValue<T>(value: T | undefined, message: string): T {
    if (value === undefined || value === null) {
        throw new Error(message);
    }
    return value;
}

// ----------------------------- SEED RUNNER -----------------------------------------------

async function main() {
    const basePlans = loadJson<BasePlanSeed[]>("base-plans.json");
    const businessesFile = loadJson<BusinessesFile>("businesses.json");
    const branchSeeds = loadJson<BranchSeed[]>("branches.json");
    const supplierSeeds = loadJson<SupplierSeed[]>("suppliers.json");
    const categorySeeds = loadJson<CategorySeed[]>("categories.json");
    const productSeeds = loadJson<ProductSeed[]>("products.json");
    const inventorySeeds = loadJson<InventorySeed[]>("inventory.json");
    const userSeeds = loadJson<UserSeed[]>("users.json");
    const offerSeeds = loadJson<OfferSeed[]>("offers.json");
    const transactionSeeds = loadJson<TransactionSeed[]>("transactions.json");

    const businessSeeds = Object.values(businessesFile);

    // --- Validation ---
    assertUnique(businessSeeds.map((b) => b.key), "business key");
    assertUnique(branchSeeds.map((b) => b.key), "branch key");
    assertUnique(userSeeds.map((u) => u.email), "user email");
    assertUnique(offerSeeds.map((o) => o.key), "offer key");
    assertUnique(productSeeds.map((p) => `${p.businessKey}::${p.productName}`), "product (business+name)");
    assertUnique(supplierSeeds.map((s) => `${s.businessKey}::${s.supplierName}`), "supplier (business+name)");
    assertUnique(categorySeeds.map((c) => `${c.businessKey}::${c.categoryName}`), "category (business+name)");

    const businessKeySet = new Set(businessSeeds.map((b) => b.key));
    const branchKeySet = new Set(branchSeeds.map((b) => b.key));
    const productNameSet = new Set(productSeeds.map((p) => p.productName));

    for (const branch of branchSeeds) {
        if (!businessKeySet.has(branch.businessKey)) {
            throw new Error(`Seed validation failed: branch "${branch.key}" references unknown business "${branch.businessKey}"`);
        }
    }
    for (const supplier of supplierSeeds) {
        if (!businessKeySet.has(supplier.businessKey)) {
            throw new Error(`Seed validation failed: supplier "${supplier.supplierName}" references unknown business "${supplier.businessKey}"`);
        }
    }
    for (const category of categorySeeds) {
        if (!businessKeySet.has(category.businessKey)) {
            throw new Error(`Seed validation failed: category "${category.categoryName}" references unknown business "${category.businessKey}"`);
        }
    }
    for (const product of productSeeds) {
        if (!businessKeySet.has(product.businessKey)) {
            throw new Error(`Seed validation failed: product "${product.productName}" references unknown business "${product.businessKey}"`);
        }
        const supplierExists = supplierSeeds.some(
            (s) => s.businessKey === product.businessKey && s.supplierName === product.supplierName
        );
        if (!supplierExists) {
            throw new Error(`Seed validation failed: product "${product.productName}" references unknown supplier "${product.supplierName}"`);
        }
        const categoryExists = categorySeeds.some(
            (c) => c.businessKey === product.businessKey && c.categoryName === product.categoryName
        );
        if (!categoryExists) {
            throw new Error(`Seed validation failed: product "${product.productName}" references unknown category "${product.categoryName}"`);
        }
    }
    for (const inv of inventorySeeds) {
        if (!branchKeySet.has(inv.branchKey)) {
            throw new Error(`Seed validation failed: inventory references unknown branch "${inv.branchKey}"`);
        }
        if (!productNameSet.has(inv.productName)) {
            throw new Error(`Seed validation failed: inventory references unknown product "${inv.productName}"`);
        }
    }
    for (const user of userSeeds) {
        if (user.businessKey !== null && !businessKeySet.has(user.businessKey)) {
            throw new Error(`Seed validation failed: user "${user.email}" references unknown business "${user.businessKey}"`);
        }
        if (user.branchKey !== null && !branchKeySet.has(user.branchKey)) {
            throw new Error(`Seed validation failed: user "${user.email}" references unknown branch "${user.branchKey}"`);
        }
        if (user.role === "SUPERADMIN" && user.businessKey !== null) {
            throw new Error(`Seed validation failed: SUPERADMIN "${user.email}" must not have a businessKey`);
        }
        if ((user.role === "BRANCHMANAGER" || user.role === "CASHIER") && !user.branchKey) {
            throw new Error(`Seed validation failed: ${user.role} "${user.email}" must have a branchKey`);
        }
    }
    for (const offer of offerSeeds) {
        if (!businessKeySet.has(offer.businessKey)) {
            throw new Error(`Seed validation failed: offer "${offer.key}" references unknown business "${offer.businessKey}"`);
        }
        for (const bk of offer.branchKeys) {
            if (!branchKeySet.has(bk)) {
                throw new Error(`Seed validation failed: offer "${offer.key}" references unknown branch "${bk}"`);
            }
        }
        for (const op of offer.products) {
            if (!productNameSet.has(op.productName)) {
                throw new Error(`Seed validation failed: offer "${offer.key}" references unknown product "${op.productName}"`);
            }
        }
    }
    const offerKeySet = new Set(offerSeeds.map((o) => o.key));
    const cashierEmailSet = new Set(userSeeds.filter((u) => u.role === "CASHIER").map((u) => u.email));
    for (const tx of transactionSeeds) {
        if (!branchKeySet.has(tx.branchKey)) {
            throw new Error(`Seed validation failed: transaction references unknown branch "${tx.branchKey}"`);
        }
        if (!cashierEmailSet.has(tx.cashierEmail)) {
            throw new Error(`Seed validation failed: transaction references unknown cashier "${tx.cashierEmail}"`);
        }
        if (tx.withOverallOffer) {
            if (!tx.overallOfferKey || !offerKeySet.has(tx.overallOfferKey)) {
                throw new Error(`Seed validation failed: transaction references unknown overall offer "${tx.overallOfferKey}"`);
            }
        }
        for (const item of tx.items) {
            if (!productNameSet.has(item.productName)) {
                throw new Error(`Seed validation failed: transaction references unknown product "${item.productName}"`);
            }
        }
    }

    // --- Wipe (FK-safe order) ---
    await prisma.transactionItem.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.branchInventoryItem.deleteMany();
    await prisma.branchWideOfferProduct.deleteMany();
    await prisma.branchWideOfferBranch.deleteMany();
    await prisma.branchWideOffer.deleteMany();
    await prisma.productCategory.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.supplier.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.businessSubscription.deleteMany();
    await prisma.businessPaymentMethod.deleteMany();
    await prisma.business.deleteMany();
    await prisma.subscription.deleteMany();
    // --- Businesses ---
    const businessIdByKey = new Map<string, number>();
    for (const seed of businessSeeds) {
        const created = await prisma.business.create({
            data: {
                name: seed.name,
                location: seed.location,
            },
        });
        businessIdByKey.set(seed.key, created.id);
    }

    // --- Branches ---
    const branchIdByKey = new Map<string, number>();
    const branchBusinessKeyByKey = new Map<string, string>();
    for (const seed of branchSeeds) {
        const businessId = requireValue(
            businessIdByKey.get(seed.businessKey),
            `Seed failed: business "${seed.businessKey}" not found for branch "${seed.key}"`
        );
        const created = await prisma.branch.create({
            data: {
                location: seed.location,
                accountLimit: seed.accountLimit,
                businessId,
            },
        });
        branchIdByKey.set(seed.key, created.id);
        branchBusinessKeyByKey.set(seed.key, seed.businessKey);
    }

    // --- Base plans ---
    await prisma.subscription.createMany({
        data: basePlans.map((plan) => ({
            ...plan,
            isBase: true,
        })),
    });

    const planByPackageType = new Map<string, { id: number; baseCost: number; additionalBranchCost: number; hqAdminAccountLimit: number; branchManagerAccountLimit: number; cashierAccountLimit: number }>();
    for (const plan of basePlans) {
        const created = await prisma.subscription.findFirstOrThrow({ where: { packageType: plan.packageType } });
        planByPackageType.set(plan.packageType, {
            id: created.id,
            baseCost: plan.baseCost,
            additionalBranchCost: plan.additionalBranchCost,
            hqAdminAccountLimit: plan.hqAdminAccountLimit,
            branchManagerAccountLimit: plan.branchManagerAccountLimit,
            cashierAccountLimit: plan.cashierAccountLimit,
        });
    }

    // --- Business subscriptions + payment methods ---
    for (const seed of businessSeeds) {
        const businessId = requireValue(businessIdByKey.get(seed.key), `Seed failed: business "${seed.key}" missing`);
        const plan = requireValue(
            planByPackageType.get(seed.subscription.planPackageType),
            `Seed failed: plan "${seed.subscription.planPackageType}" not found for business "${seed.key}"`
        );
        const dateApplied = seed.subscription.dateApplied === "now" ? new Date() : new Date(seed.subscription.dateApplied);
        if (Number.isNaN(dateApplied.getTime())) {
            throw new Error(`Seed failed: invalid dateApplied for business "${seed.key}"`);
        }
        const totalCost = plan.baseCost + seed.subscription.additionalBranches * plan.additionalBranchCost;

        await prisma.businessSubscription.create({
            data: {
                dateApplied,
                additionalBranches: seed.subscription.additionalBranches,
                totalCost,
                hqAdminLimit: plan.hqAdminAccountLimit,
                branchManagerLimit: plan.branchManagerAccountLimit,
                cashierLimit: plan.cashierAccountLimit,
                autoRenew: seed.subscription.autoRenew,
                subscriptionId: plan.id,
                businessId,
            },
        });

        await prisma.businessPaymentMethod.create({
            data: {
                cardHolderName: seed.paymentMethod.cardHolderName,
                cardLast4: seed.paymentMethod.cardLast4,
                expirationDate: seed.paymentMethod.expirationDate,
                billingEmail: seed.paymentMethod.billingEmail,
                isDefault: seed.paymentMethod.isDefault,
                businessId,
            },
        });
    }

    // --- Suppliers ---
    const supplierIdByBusinessAndName = new Map<string, number>();
    for (const seed of supplierSeeds) {
        const businessId = requireValue(
            businessIdByKey.get(seed.businessKey),
            `Seed failed: business "${seed.businessKey}" not found for supplier "${seed.supplierName}"`
        );
        const created = await prisma.supplier.create({
            data: {
                supplierName: seed.supplierName,
                contactPerson: seed.contactPerson,
                email: seed.email,
                contactNumber: seed.contactNumber,
                address: seed.address,
                businessId,
            },
        });
        supplierIdByBusinessAndName.set(`${seed.businessKey}::${seed.supplierName}`, created.id);
    }

    // --- Categories ---
    const categoryIdByBusinessAndName = new Map<string, number>();
    for (const seed of categorySeeds) {
        const businessId = requireValue(
            businessIdByKey.get(seed.businessKey),
            `Seed failed: business "${seed.businessKey}" not found for category "${seed.categoryName}"`
        );
        const created = await prisma.category.create({
            data: {
                categoryName: seed.categoryName,
                businessId,
            },
        });
        categoryIdByBusinessAndName.set(`${seed.businessKey}::${seed.categoryName}`, created.id);
    }

    // --- Products ---
    const productIdByBusinessAndName = new Map<string, number>();
    const productIdByName = new Map<string, number>();
    for (const seed of productSeeds) {
        const businessId = requireValue(
            businessIdByKey.get(seed.businessKey),
            `Seed failed: business "${seed.businessKey}" not found for product "${seed.productName}"`
        );
        const supplierId = requireValue(
            supplierIdByBusinessAndName.get(`${seed.businessKey}::${seed.supplierName}`),
            `Seed failed: supplier "${seed.supplierName}" not found for product "${seed.productName}"`
        );
        const created = await prisma.product.create({
            data: {
                productName: seed.productName,
                basePrice: seed.basePrice,
                shelfPrice: seed.shelfPrice,
                businessId,
                supplierId,
            },
        });
        productIdByBusinessAndName.set(`${seed.businessKey}::${seed.productName}`, created.id);
        // Also keep a name-only map for single-business lookups (main business products are unique by name).
        productIdByName.set(seed.productName, created.id);
    }

    // --- Product-category junction ---
    await prisma.productCategory.createMany({
        data: productSeeds.map((seed) => {
            const categoryId = requireValue(
                categoryIdByBusinessAndName.get(`${seed.businessKey}::${seed.categoryName}`),
                `Seed failed: category "${seed.categoryName}" not found for product "${seed.productName}"`
            );
            const productId = requireValue(
                productIdByBusinessAndName.get(`${seed.businessKey}::${seed.productName}`),
                `Seed failed: product "${seed.productName}" not found for product-category link`
            );
            return { categoryId, productId };
        }),
    });

    // --- Branch inventory ---
    await prisma.branchInventoryItem.createMany({
        data: inventorySeeds.map((seed) => {
            const branchId = requireValue(
                branchIdByKey.get(seed.branchKey),
                `Seed failed: branch "${seed.branchKey}" not found for inventory`
            );
            const productId = requireValue(
                productIdByName.get(seed.productName),
                `Seed failed: product "${seed.productName}" not found for inventory`
            );
            return {
                branchId,
                productId,
                quantity: seed.quantity,
                reorderThreshold: seed.reorderThreshold,
            };
        }),
    });
    // --- Users ---
    const hashedPassword = await HashUtil.hashPassword("password123");
    await prisma.user.createMany({
        data: userSeeds.map((seed) => {
            const businessId = seed.businessKey ? requireValue(
                businessIdByKey.get(seed.businessKey),
                `Seed failed: business "${seed.businessKey}" not found for user "${seed.email}"`
            ) : null;
            const branchId = seed.branchKey ? requireValue(
                branchIdByKey.get(seed.branchKey),
                `Seed failed: branch "${seed.branchKey}" not found for user "${seed.email}"`
            ) : null;

            if (seed.branchKey && seed.businessKey) {
                const branchBusinessKey = branchBusinessKeyByKey.get(seed.branchKey);
                if (branchBusinessKey !== seed.businessKey) {
                    throw new Error(`Seed failed: user "${seed.email}" branch "${seed.branchKey}" does not belong to business "${seed.businessKey}"`);
                }
            }

            return {
                email: seed.email,
                password: hashedPassword,
                firstName: seed.firstName,
                lastName: seed.lastName,
                role: seed.role,
                businessId,
                branchId,
                accountStatus: seed.accountStatus,
                resetToken: seed.resetToken ?? null,
                resetTokenExpiresAt: seed.resetTokenExpiresAt ? new Date(seed.resetTokenExpiresAt) : null,
            };
        }),
    });

    // --- Offers ---
    const now = new Date();
    const dayInMs = 24 * 60 * 60 * 1000;
    const offerIdByKey = new Map<string, number>();

    for (const seed of offerSeeds) {
        const businessId = requireValue(
            businessIdByKey.get(seed.businessKey),
            `Seed failed: business "${seed.businessKey}" not found for offer "${seed.key}"`
        );
        const startDate = new Date(now.getTime() - seed.startDaysAgo * dayInMs);
        const endDate = new Date(now.getTime() + seed.endDaysFromNow * dayInMs);

        const created = await prisma.branchWideOffer.create({
            data: {
                businessId,
                offerName: seed.offerName,
                description: seed.description,
                offerType: seed.offerType,
                offerStatus: seed.offerStatus,
                discountType: seed.discountType ?? undefined,
                overallDiscountValue: seed.overallDiscountValue ?? undefined,
                isExclusive: seed.isExclusive,
                startDate,
                endDate,
            },
        });
        offerIdByKey.set(seed.key, created.id);

        if (seed.branchKeys.length > 0) {
            await prisma.branchWideOfferBranch.createMany({
                data: seed.branchKeys.map((branchKey) => {
                    const branchId = requireValue(
                        branchIdByKey.get(branchKey),
                        `Seed failed: branch "${branchKey}" not found for offer "${seed.key}"`
                    );
                    return {
                        branchId,
                        branchWideOfferId: created.id,
                    };
                }),
            });
        }

        if (seed.products.length > 0) {
            await prisma.branchWideOfferProduct.createMany({
                data: seed.products.map((p) => {
                    const productId = requireValue(
                        productIdByName.get(p.productName),
                        `Seed failed: product "${p.productName}" not found for offer "${seed.key}"`
                    );
                    return {
                        branchWideOfferId: created.id,
                        productId,
                        unitDiscountValue: p.unitDiscountValue,
                        requiredQuantity: p.requiredQuantity,
                        discountType: p.discountType,
                    };
                }),
            });
        }
    }
    // --- Transactions ---
    const users = await prisma.user.findMany({
        select: { id: true, email: true, role: true, businessId: true, branchId: true },
    });
    const userByEmail = new Map(users.map((user) => [user.email, user]));

    let seededTxCount = 0;
    const totalTx = transactionSeeds.length;

    for (const seed of transactionSeeds) {
        const branchId = requireValue(
            branchIdByKey.get(seed.branchKey),
            `Seed failed: branch "${seed.branchKey}" is missing from the branch map`
        );

        const cashier = userByEmail.get(seed.cashierEmail);
        if (!cashier) {
            throw new Error(`Seed failed: cashier "${seed.cashierEmail}" not found`);
        }
        if (cashier.branchId !== branchId) {
            throw new Error(
                `Seed failed: cashier "${seed.cashierEmail}" does not belong to branch "${seed.branchKey}"`
            );
        }

        const items: PricingItem[] = seed.items.map((item) => {
            const productId = requireValue(
                productIdByName.get(item.productName),
                `Seed failed: product "${item.productName}" is missing from the product map`
            );
            return {
                productId,
                branchWideOfferId: null,
                quantity: item.quantity,
            };
        });

        if (seed.withOverallOffer) {
            const offerKey = requireValue(seed.overallOfferKey, "Seed failed: withOverallOffer is true but overallOfferKey is missing");
            const branchWideOfferId = requireValue(
                offerIdByKey.get(offerKey),
                `Seed failed: overall offer "${offerKey}" not found`
            );
            items.push({
                productId: null,
                branchWideOfferId,
                quantity: 1,
                isBundle: true,
            });
        }

        const priced = await priceItems(items, cashier);

        const transaction = await prisma.transaction.create({
            data: {
                branchId,
                userId: cashier.id,
                dateofTransaction: new Date(now.getTime() - seed.daysAgo * dayInMs),
                paymentMethod: seed.paymentMethod,
                status: seed.status,
                discount: priced.discount,
                totalPrice: priced.totalPrice,
            },
        });

        await prisma.transactionItem.createMany({
            data: priced.rows.map((row) => ({ ...row, transactionId: transaction.id })),
        });

        seededTxCount++;
        if (seededTxCount % 100 === 0 || seededTxCount === totalTx) {
            console.log(`Seeded transactions: ${seededTxCount}/${totalTx}`);
        }
    }
    // --- Summary ---
    const [
        businessesCount,
        branchesCount,
        suppliersCount,
        categoriesCount,
        productsCount,
        productCategories,
        branchInventoryItems,
        usersCount,
        offersCount,
        offerBranches,
        offerProducts,
        transactionsCount,
        transactionItemsCount,
        completeTransactions,
        voidTransactions,
        refundedTransactions,
    ] = await Promise.all([
        prisma.business.count(),
        prisma.branch.count(),
        prisma.supplier.count(),
        prisma.category.count(),
        prisma.product.count(),
        prisma.productCategory.count(),
        prisma.branchInventoryItem.count(),
        prisma.user.count(),
        prisma.branchWideOffer.count(),
        prisma.branchWideOfferBranch.count(),
        prisma.branchWideOfferProduct.count(),
        prisma.transaction.count(),
        prisma.transactionItem.count(),
        prisma.transaction.count({ where: { status: TransactionStatusType.COMPLETE } }),
        prisma.transaction.count({ where: { status: TransactionStatusType.VOID } }),
        prisma.transaction.count({ where: { status: TransactionStatusType.REFUNDED } }),
    ]);

    console.log("Seed complete:", {
        businesses: businessesCount,
        branches: branchesCount,
        suppliers: suppliersCount,
        categories: categoriesCount,
        products: productsCount,
        productCategories,
        branchInventoryItems,
        users: usersCount,
        offers: offersCount,
        offerBranches,
        offerProducts,
        transactions: transactionsCount,
        transactionItems: transactionItemsCount,
        transactionStatusBreakdown: {
            complete: completeTransactions,
            void: voidTransactions,
            refunded: refundedTransactions,
        },
    });
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });
