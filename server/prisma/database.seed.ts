// BuyBuyin Shared Imports
import {
    AccountStatusType,
    DiscountType,
    OfferStatusType,
    OfferType,
    PaymentMethodType,
    TransactionStatusType,
} from "@buybuyin/shared/prisma/enums";

// Services
import { priceItems, type PricingItem } from "../src/service/transactionPricing.service";

import prisma from "../src/config/prisma.config";
import HashUtil from "../src/utils/hash.util";

// Seed Types
type SupplierSeed = {
    supplierName: string;
    contactPerson: string;
    email: string;
    contactNumber: string;
    address: string;
};

type ProductSeed = {
    productName: string;
    categoryName: string;
    shelfPrice: number;
    supplierName: string;
};

type InventorySeed = {
    productName: string;
    quantity: number;
    reorderThreshold: number;
};

type UserSeed = {
    email: string;
    firstName: string;
    lastName: string;
    role: "SUPERADMIN" | "HQADMIN" | "BRANCHMANAGER" | "CASHIER";
    businessId: number | null;
    branchKey: string | null;
    accountStatus: AccountStatusType;
    // Optional fields for testing resend/status flows (reset tokens are placeholders in dev seed)
    resetToken?: string | null;
    resetTokenExpiresAt?: Date | null;
};

type OfferSeed = {
    offerName: string;
    description: string;
    offerType: OfferType;
    offerStatus: OfferStatusType;
    discountType?: DiscountType;
    overallDiscountValue?: number;
};

type TransactionSeed = {
    branchKey: string;
    cashierEmail: string;
    productNames: string[];
    quantity: number;
    daysAgo: number;
    paymentMethod: PaymentMethodType;
    withOverallOffer: boolean;
    status: TransactionStatusType;
};

type BranchSeed = {
    key: string;
    location: string;
    accountLimit: number;
};

// The permanent base subscription plans seeded on a fresh database.
// These are marked isBase so they can be edited but never deleted by SUPER ADMINs.
// Account limits scale with each included branch: 2 HQ admins, 2 branch managers, 5 cashiers.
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

const BASE_PLAN_SEEDS: BasePlanSeed[] = [
    {
        packageType: "BASIC",
        packageName: "Basic",
        description: "For small businesses getting started",
        numberBranches: 1,
        baseCost: 1999,
        additionalBranchCost: 999,
        duration: 1,
        hqAdminAccountLimit: 2,
        branchManagerAccountLimit: 2,
        cashierAccountLimit: 5,
    },
    {
        packageType: "PRO",
        packageName: "Pro",
        description: "For growing businesses with more branches",
        numberBranches: 5,
        baseCost: 4999,
        additionalBranchCost: 999,
        duration: 1,
        hqAdminAccountLimit: 10,
        branchManagerAccountLimit: 10,
        cashierAccountLimit: 25,
    },
    {
        packageType: "ENTERPRISE",
        packageName: "Enterprise",
        description: "For large businesses needing maximum capacity",
        numberBranches: 10,
        baseCost: 8999,
        additionalBranchCost: 999,
        duration: 1,
        hqAdminAccountLimit: 20,
        branchManagerAccountLimit: 20,
        cashierAccountLimit: 50,
    },
];

// Supplier Data
const supplierSeeds: SupplierSeed[] = [
    {
        supplierName: "OfficeWorld PH",
        contactPerson: "John Doe",
        contactNumber: "09817929146",
        email: "restock@officeworldph.net",
        address: "123 Ayala Avenue, Makati City, Metro Manila, 1226",
    },
    {
        supplierName: "Printex PH",
        contactPerson: "Jane Doe",
        contactNumber: "09957222447",
        email: "order@printexph.com",
        address: "45 Quezon Avenue, Diliman, Quezon City, 1101",
    },
    {
        supplierName: "Taytay Garments Co.",
        contactPerson: "Mateo Santos",
        contactNumber: "09175558899",
        email: "b2b@taytaygarments.ph",
        address: "Block 4, Lot 12, Kadalagahan St., Taytay, Rizal, 1920",
    },
    {
        supplierName: "Manila Textile Distributors",
        contactPerson: "Sofia Reyes",
        contactNumber: "09183334455",
        email: "wholesale@manilatextile.com",
        address: "842 Juan Luna St., Binondo, Manila, 1006",
    },
    {
        supplierName: "Vivas Apparel Manufacturing",
        contactPerson: "Carlos Vivas",
        contactNumber: "09227776611",
        email: "factory@vivasapparel.com.ph",
        address: "12 Industrial Highway, Bagumbayan, Taguig City, 1630",
    },
    {
        supplierName: "Island Styles Garments",
        contactPerson: "Mikaela Cruz",
        contactNumber: "09176664422",
        email: "hello@islandstyles.ph",
        address: "22 Sampaguita St., Lucban, Quezon, 4328",
    },
];

// Category Data
const categorySeeds: { categoryName: string }[] = [
    { categoryName: "Printing" },
    { categoryName: "General" },
    { categoryName: "Polo Shirts" },
    { categoryName: "Activewear" },
    { categoryName: "Jackets" },
    { categoryName: "Accessories" },
    { categoryName: "Shorts" },
    { categoryName: "T-Shirts" },
    { categoryName: "Jeans" },
    { categoryName: "Hoodies" },
    { categoryName: "Dresses" },
];

// Product Data
const productSeeds: ProductSeed[] = [
    {
        productName: "Thermal Receipt Paper 80mm",
        categoryName: "Printing",
        shelfPrice: 48.0,
        supplierName: "Printex PH",
    },
    {
        productName: "Ballpen Black (Box/12)",
        categoryName: "General",
        shelfPrice: 72.0,
        supplierName: "OfficeWorld PH",
    },
    {
        productName: "Premium Pique Polo Shirt (Navy - L)",
        categoryName: "Polo Shirts",
        shelfPrice: 599.0,
        supplierName: "Taytay Garments Co.",
    },
    {
        productName: "Performance Jogger Pants (Charcoal - M)",
        categoryName: "Activewear",
        shelfPrice: 799.0,
        supplierName: "Vivas Apparel Manufacturing",
    },
    {
        productName: "Athletic Mesh Gym Shorts (Black - XL)",
        categoryName: "Activewear",
        shelfPrice: 450.0,
        supplierName: "Vivas Apparel Manufacturing",
    },
    {
        productName: "Knitted Crop Cardigan (Beige - FS)",
        categoryName: "Jackets",
        shelfPrice: 699.0,
        supplierName: "Island Styles Garments",
    },
    {
        productName: "Canvas Tote Bag (Eco Cream)",
        categoryName: "Accessories",
        shelfPrice: 250.0,
        supplierName: "Manila Textile Distributors",
    },
    {
        productName: "High-Waisted Denim Shorts (Light Wash - 28)",
        categoryName: "Shorts",
        shelfPrice: 699.0,
        supplierName: "Manila Textile Distributors",
    },
    {
        productName: "Classic Cotton Crewneck (White - L)",
        categoryName: "T-Shirts",
        shelfPrice: 399.0,
        supplierName: "Taytay Garments Co.",
    },
    {
        productName: "Waterproof Windbreaker Jacket (Navy - M)",
        categoryName: "Jackets",
        shelfPrice: 1899.0,
        supplierName: "Vivas Apparel Manufacturing",
    },
    {
        productName: "Classic Cotton Crewneck (Black - M)",
        categoryName: "T-Shirts",
        shelfPrice: 399.0,
        supplierName: "Taytay Garments Co.",
    },
    {
        productName: "Slim Fit Denim Jeans (Dark Wash - 32)",
        categoryName: "Jeans",
        shelfPrice: 1299.0,
        supplierName: "Manila Textile Distributors",
    },
    {
        productName: "Oversized Streetwear Hoodie (Sage - L)",
        categoryName: "Hoodies",
        shelfPrice: 1499.0,
        supplierName: "Vivas Apparel Manufacturing",
    },
    {
        productName: "Floral Summer Midi Dress (Pastel - S)",
        categoryName: "Dresses",
        shelfPrice: 899.0,
        supplierName: "Island Styles Garments",
    },
];

const branchSeeds: BranchSeed[] = [
    { key: "main", location: "Main Branch - Quezon City", accountLimit: 20 },
    { key: "north", location: "North Branch - Makati City", accountLimit: 15 },
    { key: "south", location: "South Branch - Cebu City", accountLimit: 15 },
];

// Branch Inventory Data (varied per branch so dashboards differ)
const inventoryByBranch: Record<string, InventorySeed[]> = {
    main: [
        { productName: "Thermal Receipt Paper 80mm", quantity: 144, reorderThreshold: 30 },
        { productName: "Ballpen Black (Box/12)", quantity: 0, reorderThreshold: 10 },
        { productName: "Premium Pique Polo Shirt (Navy - L)", quantity: 18, reorderThreshold: 25 },
        { productName: "Performance Jogger Pants (Charcoal - M)", quantity: 85, reorderThreshold: 20 },
        { productName: "Athletic Mesh Gym Shorts (Black - XL)", quantity: 12, reorderThreshold: 30 },
        { productName: "Knitted Crop Cardigan (Beige - FS)", quantity: 62, reorderThreshold: 15 },
        { productName: "Canvas Tote Bag (Eco Cream)", quantity: 110, reorderThreshold: 40 },
        { productName: "High-Waisted Denim Shorts (Light Wash - 28)", quantity: 40, reorderThreshold: 20 },
        { productName: "Classic Cotton Crewneck (White - L)", quantity: 120, reorderThreshold: 50 },
        { productName: "Waterproof Windbreaker Jacket (Navy - M)", quantity: 5, reorderThreshold: 15 },
        { productName: "Classic Cotton Crewneck (Black - M)", quantity: 0, reorderThreshold: 50 },
        { productName: "Slim Fit Denim Jeans (Dark Wash - 32)", quantity: 0, reorderThreshold: 20 },
        { productName: "Oversized Streetwear Hoodie (Sage - L)", quantity: 0, reorderThreshold: 15 },
        { productName: "Floral Summer Midi Dress (Pastel - S)", quantity: 0, reorderThreshold: 15 },
    ],
    north: [
        { productName: "Thermal Receipt Paper 80mm", quantity: 96, reorderThreshold: 30 },
        { productName: "Ballpen Black (Box/12)", quantity: 24, reorderThreshold: 10 },
        { productName: "Premium Pique Polo Shirt (Navy - L)", quantity: 40, reorderThreshold: 25 },
        { productName: "Performance Jogger Pants (Charcoal - M)", quantity: 30, reorderThreshold: 20 },
        { productName: "Athletic Mesh Gym Shorts (Black - XL)", quantity: 55, reorderThreshold: 30 },
        { productName: "Knitted Crop Cardigan (Beige - FS)", quantity: 10, reorderThreshold: 15 },
        { productName: "Canvas Tote Bag (Eco Cream)", quantity: 70, reorderThreshold: 40 },
        { productName: "High-Waisted Denim Shorts (Light Wash - 28)", quantity: 18, reorderThreshold: 20 },
        { productName: "Classic Cotton Crewneck (White - L)", quantity: 60, reorderThreshold: 50 },
        { productName: "Waterproof Windbreaker Jacket (Navy - M)", quantity: 22, reorderThreshold: 15 },
        { productName: "Classic Cotton Crewneck (Black - M)", quantity: 35, reorderThreshold: 50 },
        { productName: "Slim Fit Denim Jeans (Dark Wash - 32)", quantity: 14, reorderThreshold: 20 },
        { productName: "Oversized Streetwear Hoodie (Sage - L)", quantity: 8, reorderThreshold: 15 },
        { productName: "Floral Summer Midi Dress (Pastel - S)", quantity: 26, reorderThreshold: 15 },
    ],
    south: [
        { productName: "Thermal Receipt Paper 80mm", quantity: 60, reorderThreshold: 30 },
        { productName: "Ballpen Black (Box/12)", quantity: 8, reorderThreshold: 10 },
        { productName: "Premium Pique Polo Shirt (Navy - L)", quantity: 52, reorderThreshold: 25 },
        { productName: "Performance Jogger Pants (Charcoal - M)", quantity: 16, reorderThreshold: 20 },
        { productName: "Athletic Mesh Gym Shorts (Black - XL)", quantity: 0, reorderThreshold: 30 },
        { productName: "Knitted Crop Cardigan (Beige - FS)", quantity: 34, reorderThreshold: 15 },
        { productName: "Canvas Tote Bag (Eco Cream)", quantity: 45, reorderThreshold: 40 },
        { productName: "High-Waisted Denim Shorts (Light Wash - 28)", quantity: 75, reorderThreshold: 20 },
        { productName: "Classic Cotton Crewneck (White - L)", quantity: 48, reorderThreshold: 50 },
        { productName: "Waterproof Windbreaker Jacket (Navy - M)", quantity: 12, reorderThreshold: 15 },
        { productName: "Classic Cotton Crewneck (Black - M)", quantity: 20, reorderThreshold: 50 },
        { productName: "Slim Fit Denim Jeans (Dark Wash - 32)", quantity: 28, reorderThreshold: 20 },
        { productName: "Oversized Streetwear Hoodie (Sage - L)", quantity: 18, reorderThreshold: 15 },
        { productName: "Floral Summer Midi Dress (Pastel - S)", quantity: 6, reorderThreshold: 15 },
    ],
};

// Offer Data
const overallOfferSeed: OfferSeed = {
    offerName: "10% Off Overall",
    description: "Applied to seeded transactions through the shared pricing service",
    offerType: OfferType.OVERALL,
    offerStatus: OfferStatusType.ENABLED,
    discountType: DiscountType.PERCENTAGE,
    overallDiscountValue: 10,
};

const individualOfferSeed: OfferSeed = {
    offerName: "Canvas Tote Bag Special",
    description: "Individual offer for the offers page; never used as a transaction discount",
    offerType: OfferType.INDIVIDUAL,
    offerStatus: OfferStatusType.ENABLED,
};

// User Data (keeps existing dev credential emails working)
// --- Manage Users (Phase 4) test accounts (password for all seeded dev users: "password123") ---
// SUPERADMIN: superadmin@gmail.com (ACTIVE)
// HQ Admin: hqadmin@gmail.com (ACTIVE)
// Branch Managers: branchmanager@gmail.com (Main, ACTIVE), bm.north@buybuyin.com (North, ACTIVE),
//   bm.south@buybuyin.com (South, ACTIVE). Optional test: bm.unverified.north@buybuyin.com (North, UNVERIFIED, expired reset token -> resend allowed per client logic).
// Cashiers (Main): cashier@gmail.com (ACTIVE), cashier2.main@buybuyin.com (ACTIVE), cashier.unverified.main@buybuyin.com (UNVERIFIED, expired reset token -> resend allowed).
// Cashiers (North): cashier.north@buybuyin.com (ACTIVE), cashier2.north@buybuyin.com (ACTIVE)
// Cashiers (South): cashier.south@buybuyin.com (ACTIVE), cashier2.south@buybuyin.com (ACTIVE)
// Notes: UNVERIFIED examples set resetToken to a non-empty placeholder and resetTokenExpiresAt to a past Date (expired) so client resend logic treats them as resendable.    {
const userSeeds: UserSeed[] = [
    {
        email: "superadmin@gmail.com",
        firstName: "John",
        lastName: "Doe",
        role: "SUPERADMIN",
        businessId: null,
        branchKey: null,
        accountStatus: "ACTIVE",
    },
    {
        email: "hqadmin@gmail.com",
        firstName: "John",
        lastName: "Doe",
        role: "HQADMIN",
        businessId: 0,
        branchKey: null,
        accountStatus: "ACTIVE",
    },
    {
        email: "branchmanager@gmail.com",
        firstName: "John",
        lastName: "Doe",
        role: "BRANCHMANAGER",
        businessId: 0,
        branchKey: "main",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier@gmail.com",
        firstName: "Maria",
        lastName: "Santos",
        role: "CASHIER",
        businessId: 0,
        branchKey: "main",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier2.main@buybuyin.com",
        firstName: "Kevin",
        lastName: "Reyes",
        role: "CASHIER",
        businessId: 0,
        branchKey: "main",
        accountStatus: "ACTIVE",
    },
    {
        email: "bm.north@buybuyin.com",
        firstName: "Paolo",
        lastName: "Reyes",
        role: "BRANCHMANAGER",
        businessId: 0,
        branchKey: "north",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier.north@buybuyin.com",
        firstName: "Alyssa",
        lastName: "Cruz",
        role: "CASHIER",
        businessId: 0,
        branchKey: "north",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier2.north@buybuyin.com",
        firstName: "Daniel",
        lastName: "Lim",
        role: "CASHIER",
        businessId: 0,
        branchKey: "north",
        accountStatus: "ACTIVE",
    },
    {
        email: "bm.south@buybuyin.com",
        firstName: "Leah",
        lastName: "Garcia",
        role: "BRANCHMANAGER",
        businessId: 0,
        branchKey: "south",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier.south@buybuyin.com",
        firstName: "Carlo",
        lastName: "Mendoza",
        role: "CASHIER",
        businessId: 0,
        branchKey: "south",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier2.south@buybuyin.com",
        firstName: "Nina",
        lastName: "Torres",
        role: "CASHIER",
        businessId: 0,
        branchKey: "south",
        accountStatus: "ACTIVE",
    },
    {
        email: "cashier.unverified.main@buybuyin.com",
        firstName: "Uma",
        lastName: "Dela Cruz",
        role: "CASHIER",
        businessId: 0,
        branchKey: "main",
        accountStatus: "UNVERIFIED",
        // Expired reset token -> client canResendVerification allows resend (UNVERIFIED + token + expired)
        resetToken: "seed-expired-reset-token-cashier-main",
        resetTokenExpiresAt: new Date("2020-01-01T00:00:00.000Z"),
    },
];

// Transaction Data (spread across branches, cashiers, time ranges, and statuses)
const transactionSeeds: TransactionSeed[] = [
    // Main branch - today / within 7 days / within 30 days / older
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Thermal Receipt Paper 80mm"],
        quantity: 2,
        daysAgo: 0,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: ["Premium Pique Polo Shirt (Navy - L)", "Canvas Tote Bag (Eco Cream)"],
        quantity: 1,
        daysAgo: 1,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Performance Jogger Pants (Charcoal - M)"],
        quantity: 1,
        daysAgo: 2,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: false,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: ["Athletic Mesh Gym Shorts (Black - XL)", "Classic Cotton Crewneck (White - L)"],
        quantity: 2,
        daysAgo: 3,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Knitted Crop Cardigan (Beige - FS)"],
        quantity: 1,
        daysAgo: 4,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: [
            "High-Waisted Denim Shorts (Light Wash - 28)",
            "Canvas Tote Bag (Eco Cream)",
            "Ballpen Black (Box/12)",
        ],
        quantity: 1,
        daysAgo: 5,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Waterproof Windbreaker Jacket (Navy - M)"],
        quantity: 1,
        daysAgo: 6,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.VOID,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: ["Classic Cotton Crewneck (Black - M)", "Thermal Receipt Paper 80mm"],
        quantity: 3,
        daysAgo: 7,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Slim Fit Denim Jeans (Dark Wash - 32)"],
        quantity: 1,
        daysAgo: 14,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: ["Oversized Streetwear Hoodie (Sage - L)", "Floral Summer Midi Dress (Pastel - S)"],
        quantity: 1,
        daysAgo: 25,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier@gmail.com",
        productNames: ["Performance Jogger Pants (Charcoal - M)", "Athletic Mesh Gym Shorts (Black - XL)"],
        quantity: 1,
        daysAgo: 45,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: false,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "main",
        cashierEmail: "cashier2.main@buybuyin.com",
        productNames: ["Premium Pique Polo Shirt (Navy - L)"],
        quantity: 2,
        daysAgo: 60,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.REFUNDED,
    },

    // North branch
    {
        branchKey: "north",
        cashierEmail: "cashier.north@buybuyin.com",
        productNames: ["Classic Cotton Crewneck (White - L)", "Canvas Tote Bag (Eco Cream)"],
        quantity: 2,
        daysAgo: 0,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier2.north@buybuyin.com",
        productNames: ["Slim Fit Denim Jeans (Dark Wash - 32)"],
        quantity: 1,
        daysAgo: 2,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: false,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier.north@buybuyin.com",
        productNames: ["Waterproof Windbreaker Jacket (Navy - M)"],
        quantity: 1,
        daysAgo: 6,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier2.north@buybuyin.com",
        productNames: ["Thermal Receipt Paper 80mm", "Ballpen Black (Box/12)"],
        quantity: 3,
        daysAgo: 10,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.VOID,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier.north@buybuyin.com",
        productNames: ["Floral Summer Midi Dress (Pastel - S)", "Knitted Crop Cardigan (Beige - FS)"],
        quantity: 1,
        daysAgo: 12,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier2.north@buybuyin.com",
        productNames: ["Performance Jogger Pants (Charcoal - M)"],
        quantity: 2,
        daysAgo: 27,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier.north@buybuyin.com",
        productNames: ["Premium Pique Polo Shirt (Navy - L)", "Athletic Mesh Gym Shorts (Black - XL)"],
        quantity: 1,
        daysAgo: 45,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "north",
        cashierEmail: "cashier2.north@buybuyin.com",
        productNames: ["Oversized Streetwear Hoodie (Sage - L)"],
        quantity: 1,
        daysAgo: 55,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.REFUNDED,
    },

    // South branch
    {
        branchKey: "south",
        cashierEmail: "cashier.south@buybuyin.com",
        productNames: ["High-Waisted Denim Shorts (Light Wash - 28)", "Classic Cotton Crewneck (Black - M)"],
        quantity: 1,
        daysAgo: 0,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier2.south@buybuyin.com",
        productNames: ["Canvas Tote Bag (Eco Cream)"],
        quantity: 3,
        daysAgo: 1,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier.south@buybuyin.com",
        productNames: ["Premium Pique Polo Shirt (Navy - L)", "Performance Jogger Pants (Charcoal - M)"],
        quantity: 1,
        daysAgo: 5,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier2.south@buybuyin.com",
        productNames: ["Knitted Crop Cardigan (Beige - FS)"],
        quantity: 2,
        daysAgo: 7,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.VOID,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier.south@buybuyin.com",
        productNames: ["Thermal Receipt Paper 80mm", "Ballpen Black (Box/12)"],
        quantity: 2,
        daysAgo: 18,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier2.south@buybuyin.com",
        productNames: ["Oversized Streetwear Hoodie (Sage - L)"],
        quantity: 1,
        daysAgo: 30,
        paymentMethod: PaymentMethodType.CARD,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier.south@buybuyin.com",
        productNames: ["Floral Summer Midi Dress (Pastel - S)", "Slim Fit Denim Jeans (Dark Wash - 32)"],
        quantity: 1,
        daysAgo: 40,
        paymentMethod: PaymentMethodType.CASH,
        withOverallOffer: false,
        status: TransactionStatusType.REFUNDED,
    },
    {
        branchKey: "south",
        cashierEmail: "cashier2.south@buybuyin.com",
        productNames: ["Waterproof Windbreaker Jacket (Navy - M)", "Canvas Tote Bag (Eco Cream)"],
        quantity: 1,
        daysAgo: 50,
        paymentMethod: PaymentMethodType.ECASH,
        withOverallOffer: true,
        status: TransactionStatusType.COMPLETE,
    },
];

// HQ subscription scenario (based on client/src/TESTINGDATA/subscriptionsData.ts)
const hqSubscriptionBranchSeeds: BranchSeed[] = [
    { key: "sta-mesa", location: "Sta. Mesa, Manila - PUP Main Campus", accountLimit: 20 },
    { key: "pasay-moa", location: "Pasay - G/F Mall of Asia, Seaside Blvd", accountLimit: 20 },
    { key: "san-juan-greenhills", location: "San Juan City - 2/F Greenhills Mall, Ortigas Ave, San Juan", accountLimit: 20 },
    { key: "pasig-estancia", location: "Pasig City - Level 3, Estancia Mall, Capitol Commons, Pasig", accountLimit: 20 },
    { key: "qc-sm-north", location: "Quezon City - UG/F SM North EDSA, EDSA cor. North Ave, Quezon City", accountLimit: 20 },
    { key: "makati-glorietta", location: "Makati City - 2/F Glorietta 4, Ayala Center, Makati", accountLimit: 20 },
    { key: "taguig-market-market", location: "Taguig City - B1/F Market! Market!, McKinley Pkwy, Taguig", accountLimit: 20 },
    { key: "mandaluyong-megamall", location: "Mandaluyong City - 3/F SM Megamall, Ortigas Center, Mandaluyong", accountLimit: 20 },
    { key: "caloocan-victory", location: "Caloocan City - 2/F Victory Central Mall, Rizal Ave, Caloocan", accountLimit: 20 },
    { key: "marikina-riverbanks", location: "Marikina City - Level 2, Riverbanks Center, Marikina", accountLimit: 20 },
    { key: "paranaque-sm-bf", location: "Paranaque City - 2/F SM City BF Paranaque, Dr. A Santos Ave", accountLimit: 20 },
    { key: "las-pinas-southmall", location: "Las Pinas City - 2/F SM Southmall, Alabang-Zapote Road, Las Pinas", accountLimit: 20 },
];

// Seed Runner
async function main() {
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

    // Business and branches
    const business = await prisma.business.create({
        data: {
            name: "BuyBuyIn Trading Corp.",
            location: "Quezon City, Metro Manila",
        },
    });

    const branches = await Promise.all(
        branchSeeds.map((branch) =>
            prisma.branch.create({
                data: {
                    location: branch.location,
                    accountLimit: branch.accountLimit,
                    businessId: business.id,
                },
            })
        )
    );
    const branchIdByKey = new Map(branchSeeds.map((seed, index) => [seed.key, branches[index]!.id]));

    // Predetermined subscription plans + an active subscription for the seeded business.
    await prisma.subscription.createMany({
        data: BASE_PLAN_SEEDS.map((plan) => ({
            ...plan,
            isBase: true,
        })),
    });

    const basicPlan = await prisma.subscription.findFirstOrThrow({ where: { packageType: "BASIC" } });
    await prisma.businessSubscription.create({
        data: {
            dateApplied: new Date(),
            additionalBranches: 0,
            totalCost: basicPlan.baseCost,
            hqAdminLimit: basicPlan.hqAdminAccountLimit,
            branchManagerLimit: basicPlan.branchManagerAccountLimit,
            cashierLimit: basicPlan.cashierAccountLimit,
            subscriptionId: basicPlan.id,
            businessId: business.id,
        },
    });

    await prisma.businessPaymentMethod.create({
        data: {
            cardHolderName: "BuyBuyIn Trading Corp.",
            cardLast4: "4562",
            expirationDate: "08/30",
            billingEmail: "billing@buybuyin.com",
            isDefault: true,
            businessId: business.id,
        },
    });

    // HQ subscription scenario business (Enterprise, monthly, next billing 2028-01-18).
    const hqSubscriptionBusiness = await prisma.business.create({
        data: {
            name: "BuyBuyIn HQ Demo Corp.",
            location: "Metro Manila",
        },
    });

    await prisma.branch.createMany({
        data: hqSubscriptionBranchSeeds.map((branch) => ({
            location: branch.location,
            accountLimit: branch.accountLimit,
            businessId: hqSubscriptionBusiness.id,
        })),
    });

    const enterprisePlan = await prisma.subscription.findFirstOrThrow({ where: { packageType: "ENTERPRISE" } });
    const hqAdditionalBranches = 2; // 10 included + 2 extra = 12 branches
    await prisma.businessSubscription.create({
        data: {
            // duration is 1 month, so expiresAt = dateApplied + 1 month = 2028-01-18
            dateApplied: new Date("2027-12-18T00:00:00.000Z"),
            additionalBranches: hqAdditionalBranches,
            totalCost: enterprisePlan.baseCost + hqAdditionalBranches * enterprisePlan.additionalBranchCost,
            hqAdminLimit: enterprisePlan.hqAdminAccountLimit,
            branchManagerLimit: enterprisePlan.branchManagerAccountLimit,
            cashierLimit: enterprisePlan.cashierAccountLimit,
            autoRenew: true,
            subscriptionId: enterprisePlan.id,
            businessId: hqSubscriptionBusiness.id,
        },
    });

    await prisma.businessPaymentMethod.create({
        data: {
            cardHolderName: "BuyBuyIn HQ",
            cardLast4: "4242",
            expirationDate: "12/28",
            billingEmail: "billing@buybuyin.com",
            isDefault: true,
            businessId: hqSubscriptionBusiness.id,
        },
    });

    const hashedPassword = await HashUtil.hashPassword("password123");

    await prisma.user.create({
        data: {
            email: "hq.enterprise@buybuyin.com",
            password: hashedPassword,
            firstName: "Harper",
            lastName: "Quinn",
            role: "HQADMIN",
            businessId: hqSubscriptionBusiness.id,
            branchId: null,
            accountStatus: "ACTIVE",
        },
    });

    // Suppliers
    const suppliers = await prisma.supplier.createManyAndReturn({
        data: supplierSeeds.map((supplier) => ({ ...supplier, businessId: business.id })),
    });
    const supplierIdByName = new Map(suppliers.map((supplier) => [supplier.supplierName, supplier.id]));

    // Categories
    const categories = await prisma.category.createManyAndReturn({
        data: categorySeeds.map((category) => ({ ...category, businessId: business.id })),
    });
    const categoryIdByName = new Map(categories.map((category) => [category.categoryName, category.id]));

    // Products
    const products = await prisma.product.createManyAndReturn({
        data: productSeeds.map((product) => ({
            productName: product.productName,
            basePrice: Math.round(product.shelfPrice * 0.6 * 100) / 100,
            shelfPrice: product.shelfPrice,
            businessId: business.id,
            supplierId: supplierIdByName.get(product.supplierName)!,
        })),
    });
    const productIdByName = new Map(products.map((product) => [product.productName, product.id]));

    // Product-category junction
    await prisma.productCategory.createMany({
        data: productSeeds.map((product) => ({
            categoryId: categoryIdByName.get(product.categoryName)!,
            productId: productIdByName.get(product.productName)!,
        })),
    });

    // Branch inventory (per branch, varied quantities)
    for (const branchSeed of branchSeeds) {
        const branchId = branchIdByKey.get(branchSeed.key)!;
        const inventorySeeds = inventoryByBranch[branchSeed.key] ?? [];
        await prisma.branchInventoryItem.createMany({
            data: inventorySeeds.map((item) => ({
                branchId,
                productId: productIdByName.get(item.productName)!,
                quantity: item.quantity,
                reorderThreshold: item.reorderThreshold,
            })),
        });
    }

    // Users
    await prisma.user.createMany({
        data: userSeeds.map((user) => ({
            email: user.email,
            password: hashedPassword,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            businessId: user.role === "SUPERADMIN" ? null : business.id,
            branchId: user.branchKey ? branchIdByKey.get(user.branchKey)! : null,
            accountStatus: user.accountStatus,
            resetToken: user.resetToken ?? null,
            resetTokenExpiresAt: user.resetTokenExpiresAt ?? null,
        })),
    });

    // Offers (dates are relative to the seed run so the offers are always active)
    const now = new Date();
    const dayInMs = 24 * 60 * 60 * 1000;
    const offerStartDate = new Date(now.getTime() - 30 * dayInMs);
    const offerEndDate = new Date(now.getTime() + 30 * dayInMs);

    const overallOffer = await prisma.branchWideOffer.create({
        data: {
            businessId: business.id,
            offerName: overallOfferSeed.offerName,
            description: overallOfferSeed.description,
            offerType: overallOfferSeed.offerType,
            offerStatus: overallOfferSeed.offerStatus,
            discountType: overallOfferSeed.discountType,
            overallDiscountValue: overallOfferSeed.overallDiscountValue,
            startDate: offerStartDate,
            endDate: offerEndDate,
        },
    });

    // Attach overall offer to all branches so each branch can have discounted transactions
    await prisma.branchWideOfferBranch.createMany({
        data: branchSeeds.map((branchSeed) => ({
            branchId: branchIdByKey.get(branchSeed.key)!,
            branchWideOfferId: overallOffer.id,
        })),
    });

    const individualOffer = await prisma.branchWideOffer.create({
        data: {
            businessId: business.id,
            offerName: individualOfferSeed.offerName,
            description: individualOfferSeed.description,
            offerType: individualOfferSeed.offerType,
            offerStatus: individualOfferSeed.offerStatus,
            startDate: offerStartDate,
            endDate: offerEndDate,
        },
    });

    await prisma.branchWideOfferBranch.create({
        data: { branchId: branchIdByKey.get("main")!, branchWideOfferId: individualOffer.id },
    });

    await prisma.branchWideOfferProduct.create({
        data: {
            branchWideOfferId: individualOffer.id,
            productId: productIdByName.get("Canvas Tote Bag (Eco Cream)")!,
            unitDiscountValue: 25,
            requiredQuantity: 1,
            discountType: DiscountType.FIXED_VALUE,
        },
    });

    // Cashier lookup for pricing validation / transaction ownership
    const users = await prisma.user.findMany({
        where: { businessId: business.id },
        select: { id: true, email: true, role: true, businessId: true, branchId: true },
    });
    const userByEmail = new Map(users.map((user) => [user.email, user]));

    const resolveProductId = (productName: string): number => {
        const productId = productIdByName.get(productName);
        if (productId === undefined) {
            throw new Error(`Seed failed: product "${productName}" is missing from the product map`);
        }
        return productId;
    };

    // Transactions priced through the shared pricing service
    for (const seed of transactionSeeds) {
        const branchId = branchIdByKey.get(seed.branchKey);
        if (branchId === undefined) {
            throw new Error(`Seed failed: branch "${seed.branchKey}" is missing from the branch map`);
        }

        const cashier = userByEmail.get(seed.cashierEmail);
        if (!cashier || cashier.branchId !== branchId) {
            throw new Error(`Seed failed: cashier "${seed.cashierEmail}" not found for branch "${seed.branchKey}"`);
        }

        const items: PricingItem[] = seed.productNames.map((productName) => ({
            productId: resolveProductId(productName),
            branchWideOfferId: null,
            quantity: seed.quantity,
        }));

        if (seed.withOverallOffer) {
            items.push({
                productId: null,
                branchWideOfferId: overallOffer.id,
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
    }

    // Summary
    const [
        businesses,
        branchesCount,
        suppliersCount,
        categoriesCount,
        productsCount,
        productCategories,
        branchInventoryItems,
        usersCount,
        offers,
        offerBranches,
        offerProducts,
        transactions,
        transactionItems,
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
        businesses,
        branches: branchesCount,
        suppliers: suppliersCount,
        categories: categoriesCount,
        products: productsCount,
        productCategories,
        branchInventoryItems,
        users: usersCount,
        offers,
        offerBranches,
        offerProducts,
        transactions,
        transactionItems,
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
