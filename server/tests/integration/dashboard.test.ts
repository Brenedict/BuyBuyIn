// General Imports
import request from "supertest";
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "@jest/globals";

// BuyBuyin Shared Imports
import { PaymentMethodType, RoleType, TransactionStatusType } from "@buybuyin/shared/prisma/enums";
import type { Branch, Product, User } from "@buybuyin/shared/prisma/client";
import type {
    BranchManagerDashboardResponse,
    HqAdminDashboardResponse,
} from "@buybuyin/shared/schema/dashboard";

// Routes
import dashboardRouter from "../../src/routes/dashboard.route";

// Prisma.config
import prisma from "../../src/config/prisma.config";
import { app, setCurrentAuthUser } from "../../jest.integration";

// Helpers
import { resetDatabase } from "../helpers/database.helper";

// Fixtures
import { mockBranch, seedCatalogue } from "../fixtures/catalogue.fixture";
import type { SeededCatalogue } from "../fixtures/catalogue.fixture";
import { PASSWORD, seedUsers } from "../fixtures/user.fixture";
import type { SeededUsers } from "../fixtures/user.fixture";

describe("Dashboard routes", () => {
    app.use("/dashboard", dashboardRouter);

    let catalogue: SeededCatalogue;
    let users: SeededUsers;
    let secondBranch: Branch;
    let alphaProduct: Product;

    const findProduct = (productName: string) => {
        const product = catalogue.products.find((entry) => entry.productName === productName);

        if (!product) {
            throw new Error(`Missing seeded product ${productName}`);
        }

        return product;
    };

    const createTransaction = async (input: {
        branchId: number;
        userId: number;
        totalPrice: number;
        status: TransactionStatusType;
        dateofTransaction: Date;
        quantity?: number;
    }) => {
        return prisma.transaction.create({
            data: {
                totalPrice: input.totalPrice,
                dateofTransaction: input.dateofTransaction,
                paymentMethod: PaymentMethodType.CASH,
                status: input.status,
                discount: 0,
                branchId: input.branchId,
                userId: input.userId,
                transactionItems: {
                    create: [
                        {
                            quantity: input.quantity ?? 1,
                            currentPrice: input.totalPrice,
                            isBundle: false,
                            productId: alphaProduct.id,
                        },
                    ],
                },
            },
        });
    };

    // ----------------------------- SETUP -----------------------------------------------------

    beforeEach(async () => {
        await resetDatabase();
        catalogue = await seedCatalogue();

        secondBranch = await prisma.branch.create({
            data: { ...mockBranch, location: "Second Branch", businessId: catalogue.business.id },
        });

        users = await seedUsers(catalogue.business.id, catalogue.branch.id, secondBranch.id);
        alphaProduct = findProduct("Alpha Shirt");

        await prisma.user.updateMany({
            where: { id: { in: [users.hqAdmin.id, users.branchManager.id, users.cashier.id, users.secondBranchManager.id] } },
            data: { accountStatus: "ACTIVE" },
        });

        const now = new Date();

        // Branch 1 (manager's branch): one COMPLETE + one VOID (not counted in totals)
        await createTransaction({
            branchId: catalogue.branch.id,
            userId: users.cashier.id,
            totalPrice: 250,
            status: TransactionStatusType.COMPLETE,
            dateofTransaction: now,
            quantity: 2,
        });
        await createTransaction({
            branchId: catalogue.branch.id,
            userId: users.cashier.id,
            totalPrice: 999,
            status: TransactionStatusType.VOID,
            dateofTransaction: now,
            quantity: 1,
        });

        // Branch 2: COMPLETE transaction should not leak into BM scope, but should count for HQ
        await createTransaction({
            branchId: secondBranch.id,
            userId: users.secondBranchManager.id,
            totalPrice: 500,
            status: TransactionStatusType.COMPLETE,
            dateofTransaction: now,
            quantity: 3,
        });
    });

    // ----------------------------- BRANCH MANAGER --------------------------------------------

    describe("GET /dashboard/branch-manager", () => {
        it("returns the branch manager dashboard scoped to the manager's branch", async () => {
            setCurrentAuthUser(users.branchManager);

            const res = await request(app).get("/dashboard/branch-manager").expect(200);

            const body = res.body as BranchManagerDashboardResponse;

            expect(Object.keys(body).sort()).toEqual([
                "activeEmployees",
                "performance",
                "recentTransactions",
                "salesOverview",
                "summary",
            ]);
            expect(body.summary.totalRevenue).toEqual({ value: 250, percentDifference: 100 });
            expect(body.summary.averageOrderValue).toEqual({ value: 250, percentDifference: 100 });
            expect(body.summary.totalOrders).toEqual({ value: 1, percentDifference: 100 });
            expect(body.summary.totalCustomers).toEqual({ value: 1, percentDifference: 100 });

            expect(body.salesOverview.labels).toHaveLength(6);
            expect(body.salesOverview.data).toHaveLength(6);
            expect(body.salesOverview.data.reduce((sum, value) => sum + value, 0)).toBe(250);

            expect(body.performance.labels).toEqual(body.salesOverview.labels);
            expect(body.performance.datasets).toHaveLength(1);
            expect(body.performance.datasets[0]).toMatchObject({ label: "This Branch", color: "crimson" });
            expect(body.performance.datasets[0]?.data.reduce((sum, value) => sum + value, 0)).toBe(250);

            expect(body.recentTransactions).toHaveLength(2);
            expect(body.recentTransactions.map((entry) => entry.totalPrice).sort((a, b) => a - b)).toEqual([250, 999]);
            for (const transaction of body.recentTransactions) {
                expect(transaction.transactionCode).toMatch(/^TXN-\d{4,}$/);
                expect(transaction.cashierName).toBe("Cara Cashier");
                expect(transaction.paymentMethod).toBe("CASH");
            }

            expect(body.activeEmployees).toEqual([
                {
                    id: users.cashier.id,
                    name: "Cara Cashier",
                    roleName: RoleType.CASHIER,
                    totalSales: 250,
                },
            ]);
        });
    });

    // ----------------------------- HQ ADMIN --------------------------------------------------

    describe("GET /dashboard/hq-admin", () => {
        it("returns the HQ dashboard aggregated across business branches", async () => {
            setCurrentAuthUser(users.hqAdmin);

            const res = await request(app).get("/dashboard/hq-admin").expect(200);

            const body = res.body as HqAdminDashboardResponse;

            expect(Object.keys(body).sort()).toEqual([
                "branchLegend",
                "branches",
                "interBranchPerformance",
                "performance",
                "salesOverview",
                "summary",
            ]);

            expect(body.summary.totalRevenue).toEqual({ value: 750, percentDifference: 100 });
            expect(body.summary.averageOrderValue).toEqual({ value: 375, percentDifference: 100 });
            expect(body.summary.totalOrders).toEqual({ value: 2, percentDifference: 100 });
            expect(body.summary.totalCustomers).toEqual({ value: 2, percentDifference: 100 });

            expect(body.salesOverview.labels).toEqual(["Quezon City Branch", "Second Branch"]);
            expect(body.salesOverview.data).toEqual([250, 500]);
            expect(body.interBranchPerformance).toEqual({
                labels: ["Quezon City Branch", "Second Branch"],
                data: [250, 500],
            });

            expect(body.performance.datasets).toHaveLength(2);
            expect(body.performance.datasets.map((dataset) => dataset.label)).toEqual([
                "Quezon City Branch",
                "Second Branch",
            ]);
            expect(body.performance.datasets[0]?.data.reduce((sum, value) => sum + value, 0)).toBe(250);
            expect(body.performance.datasets[1]?.data.reduce((sum, value) => sum + value, 0)).toBe(500);

            expect(body.branches).toEqual([
                {
                    id: catalogue.branch.id,
                    branchName: "Quezon City Branch",
                    location: `Branch #${catalogue.branch.id}`,
                    employees: 2,
                    totalSales: 250,
                },
                {
                    id: secondBranch.id,
                    branchName: "Second Branch",
                    location: `Branch #${secondBranch.id}`,
                    employees: 1,
                    totalSales: 500,
                },
            ]);
            expect(body.branchLegend).toEqual([
                { name: "Quezon City Branch", color: "sage" },
                { name: "Second Branch", color: "burgundy" },
            ]);
        });
    });

    // ----------------------------- AUTH / VALIDATION -----------------------------------------

    describe("Access and validation", () => {
        it("returns 403 when a cashier accesses the branch manager dashboard", async () => {
            setCurrentAuthUser(users.cashier);

            const res = await request(app).get("/dashboard/branch-manager").expect(403);

            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });

        it("returns 403 when an HQ admin is not attached to a business", async () => {
            const password = await bcrypt.hash(PASSWORD, 10);
            const hqAdminNoBusiness = (await prisma.user.create({
                data: {
                    email: "hqadmin.nobusiness@test.local",
                    password,
                    firstName: "Nora",
                    lastName: "NoBusiness",
                    role: RoleType.HQADMIN,
                    businessId: null,
                },
            })) as User;

            setCurrentAuthUser(hqAdminNoBusiness);

            const res = await request(app).get("/dashboard/hq-admin").expect(403);

            expect(res.body).toEqual({ error: "User is not attached to a business" });
        });

        it("returns 400 for an invalid timeframe", async () => {
            setCurrentAuthUser(users.branchManager);

            const res = await request(app).get("/dashboard/branch-manager?timeframe=invalid").expect(400);

            expect(res.body).toHaveProperty("error");
        });
    });
});
