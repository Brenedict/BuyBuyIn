import request from "supertest";
import bcrypt from "bcryptjs";
import { beforeEach, afterEach, describe, expect, it } from "@jest/globals";

import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { User } from "@buybuyin/shared/prisma/client";

import subscriptionRouter from "../../src/routes/subscription.route";
import prisma from "../../src/config/prisma.config";
import { app, setCurrentAuthUser } from "../../jest.integration";

import { resetDatabase } from "../helpers/database.helper";

const basePlanData = (packageType: "BASIC" | "PRO" | "ENTERPRISE") => ({
    packageType,
    packageName: packageType.charAt(0) + packageType.slice(1).toLowerCase(),
    numberBranches: packageType === "BASIC" ? 1 : packageType === "PRO" ? 5 : 10,
    baseCost: packageType === "BASIC" ? 1999 : packageType === "PRO" ? 4999 : 8999,
    additionalBranchCost: 999,
    duration: 1,
    hqAdminAccountLimit: packageType === "BASIC" ? 10 : packageType === "PRO" ? 50 : 100,
    branchManagerAccountLimit: packageType === "BASIC" ? 10 : packageType === "PRO" ? 50 : 100,
    cashierAccountLimit: packageType === "BASIC" ? 10 : packageType === "PRO" ? 50 : 100,
    isBase: true,
});

describe("Subscription routes", () => {
    app.use("/subscription", subscriptionRouter);

    let superAdmin: User;
    let hqAdmin: User;
    let cashier: User;
    let businessId: number;
    let basicPlanId: number;
    let proPlanId: number;

    beforeEach(async () => {
        await resetDatabase();
        setCurrentAuthUser(null);

        const password = await bcrypt.hash("password123", 10);

        superAdmin = await prisma.user.create({
            data: {
                email: "sub.superadmin@gmail.com",
                password,
                firstName: "Super",
                lastName: "Admin",
                role: RoleType.SUPERADMIN,
                accountStatus: "ACTIVE",
            },
        });

        const business = await prisma.business.create({ data: { name: "Subscriber Corp", location: "Manila" } });
        businessId = business.id;

        hqAdmin = await prisma.user.create({
            data: {
                email: "sub.hqadmin@gmail.com",
                password,
                firstName: "HQ",
                lastName: "Admin",
                role: RoleType.HQADMIN,
                businessId,
                accountStatus: "ACTIVE",
            },
        });

        cashier = await prisma.user.create({
            data: {
                email: "sub.cashier@gmail.com",
                password,
                firstName: "Cash",
                lastName: "Ier",
                role: RoleType.CASHIER,
                businessId,
                accountStatus: "ACTIVE",
            },
        });

        const basic = await prisma.subscription.create({ data: basePlanData("BASIC") });
        const pro = await prisma.subscription.create({ data: basePlanData("PRO") });
        await prisma.subscription.create({ data: basePlanData("ENTERPRISE") });
        basicPlanId = basic.id;
        proPlanId = pro.id;
    });

    afterEach(() => {
        setCurrentAuthUser(null);
    });

    describe("GET /subscription/plans", () => {
        it("returns the DB-driven plans for an HQ admin", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app).get("/subscription/plans").expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(3);
            expect(res.body.map((plan: { packageType: string }) => plan.packageType)).toEqual([
                "BASIC",
                "PRO",
                "ENTERPRISE",
            ]);
        });

        it("forbids frontline roles", async () => {
            setCurrentAuthUser(cashier);

            const res = await request(app).get("/subscription/plans").expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });

    describe("Plan management (SUPER ADMIN)", () => {
        it("fetches a single plan by id", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app).get(`/subscription/plans/${basicPlanId}`).expect(200);

            expect(res.body).toEqual(expect.objectContaining({ packageType: "BASIC", isBase: true }));
        });

        it("creates a custom plan", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app)
                .post("/subscription/plans")
                .send({
                    packageName: "Custom Gold",
                    description: "A bespoke plan",
                    numberBranches: 4,
                    baseCost: 1500,
                    additionalBranchCost: 250,
                    duration: 3,
                    hqAdminAccountLimit: 40,
                    branchManagerAccountLimit: 20,
                    cashierAccountLimit: 60,
                })
                .expect(201);

            expect(res.body).toEqual({ message: "Subscription plan created" });

            const plan = await prisma.subscription.findFirstOrThrow({ where: { packageName: "Custom Gold" } });
            expect(plan.packageType).toBe("CUSTOM_GOLD");
            expect(plan.isBase).toBe(false);
            expect(plan.hqAdminAccountLimit).toBe(40);
        });

        it("forbids creating plans for non-super admins", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/plans")
                .send({ packageName: "Nope", numberBranches: 1, baseCost: 1, duration: 1 })
                .expect(403);

            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });

        it("updates a plan (base plans are editable)", async () => {
            setCurrentAuthUser(superAdmin);

            await request(app)
                .patch(`/subscription/plans/${basicPlanId}`)
                .send({ packageName: "Basic Plus", numberBranches: 2, baseCost: 600, additionalBranchCost: 250, duration: 1, hqAdminAccountLimit: 15, branchManagerAccountLimit: 15, cashierAccountLimit: 15 })
                .expect(200);

            const plan = await prisma.subscription.findUniqueOrThrow({ where: { id: basicPlanId } });
            expect(plan.packageName).toBe("Basic Plus");
            expect(plan.numberBranches).toBe(2);
            expect(plan.isBase).toBe(true);
        });

        it("refuses to delete a base plan", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app).delete(`/subscription/plans/${basicPlanId}`).expect(400);
            expect(res.body).toEqual({ error: "Base plans cannot be deleted" });
        });

        it("refuses to delete a plan referenced by existing subscriptions", async () => {
            const custom = await prisma.subscription.create({
                data: {
                    packageType: "CUSTOM",
                    packageName: "Custom",
                    numberBranches: 2,
                    baseCost: 800,
                    additionalBranchCost: 200,
                    duration: 1,
                    hqAdminAccountLimit: 20,
                    branchManagerAccountLimit: 20,
                    cashierAccountLimit: 20,
                    isBase: false,
                },
            });
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date(),
                    additionalBranches: 0,
                    totalCost: 1000,
                    hqAdminLimit: 20,
                    branchManagerLimit: 20,
                    cashierLimit: 20,
                    subscriptionId: custom.id,
                    businessId,
                },
            });
            setCurrentAuthUser(superAdmin);

            const res = await request(app).delete(`/subscription/plans/${custom.id}`).expect(400);
            expect(res.body).toEqual({ error: "Plan is in use by existing subscriptions" });
        });

        it("deletes an unreferenced custom plan", async () => {
            const custom = await prisma.subscription.create({
                data: {
                    packageType: "CUSTOM",
                    packageName: "Custom",
                    numberBranches: 2,
                    baseCost: 800,
                    additionalBranchCost: 200,
                    duration: 1,
                    hqAdminAccountLimit: 20,
                    branchManagerAccountLimit: 20,
                    cashierAccountLimit: 20,
                    isBase: false,
                },
            });
            setCurrentAuthUser(superAdmin);

            await request(app).delete(`/subscription/plans/${custom.id}`).expect(200);

            expect(await prisma.subscription.findUnique({ where: { id: custom.id } })).toBeNull();
        });
    });

    describe("GET /subscription/business/:businessId", () => {
        it("returns null for a business without a subscription", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app).get(`/subscription/business/${businessId}`).expect(200);
            expect(res.body).toBeNull();
        });

        it("returns the active subscription for a subscribed business", async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date(),
                    additionalBranches: 0,
                    totalCost: 500,
                    hqAdminLimit: 10,
                    branchManagerLimit: 10,
                    cashierLimit: 10,
                    subscriptionId: basicPlanId,
                    businessId,
                },
            });

            setCurrentAuthUser(superAdmin);

            const res = await request(app).get(`/subscription/business/${businessId}`).expect(200);

            expect(res.body).toEqual(
                expect.objectContaining({ packageType: "BASIC", additionalBranches: 0, hqAdminLimit: 10, cashierLimit: 10 })
            );
            expect(new Date(res.body.expiresAt).getTime()).toBeGreaterThan(Date.now());
        });

        it("blocks an HQ admin from reading another business's subscription", async () => {
            const other = await prisma.business.create({ data: { name: "Other Corp", location: "Cebu" } });
            setCurrentAuthUser(hqAdmin);

            const res = await request(app).get(`/subscription/business/${other.id}`).expect(403);
            expect(res.body).toEqual({ error: "Business does not belong to you" });
        });
    });

    describe("GET /subscription/businesses", () => {
        it("lists every business with its subscription status for a super admin", async () => {
            // businessId (from beforeEach) has no subscription; seed a second subscribed business.
            const subscribed = await prisma.business.create({ data: { name: "Subscribed Co", location: "Cebu" } });
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date(),
                    additionalBranches: 0,
                    totalCost: 500,
                    hqAdminLimit: 10,
                    branchManagerLimit: 10,
                    cashierLimit: 10,
                    subscriptionId: basicPlanId,
                    businessId: subscribed.id,
                },
            });

            setCurrentAuthUser(superAdmin);

            const res = await request(app).get("/subscription/businesses").expect(200);

            const unsubscribed = res.body.find(
                (entry: { business: { id: number } }) => entry.business.id === businessId
            );
            const subscribedEntry = res.body.find(
                (entry: { business: { id: number } }) => entry.business.id === subscribed.id
            );

            expect(unsubscribed).toEqual({ business: { id: businessId, name: "Subscriber Corp", location: "Manila" }, subscription: null, isActive: false });
            expect(subscribedEntry.isActive).toBe(true);
            expect(subscribedEntry.subscription).toEqual(expect.objectContaining({ packageType: "BASIC" }));
        });

        it("only allows super admins", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app).get("/subscription/businesses").expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });

    describe("PATCH /subscription/business/:businessId/status", () => {
        beforeEach(async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date(),
                    additionalBranches: 0,
                    totalCost: 500,
                    hqAdminLimit: 10,
                    branchManagerLimit: 10,
                    cashierLimit: 10,
                    subscriptionId: basicPlanId,
                    businessId,
                },
            });
        });

        it("disables the latest subscription without deleting it", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app)
                .patch(`/subscription/business/${businessId}/status`)
                .send({ action: "disable" })
                .expect(200);

            expect(res.body).toEqual({ message: "Subscription disabled" });

            const rows = await prisma.businessSubscription.findMany({ where: { businessId } });
            expect(rows).toHaveLength(1);
            expect(rows[0].isDisabled).toBe(true);

            const active = await request(app).get(`/subscription/business/${businessId}`).expect(200);
            expect(active.body).toBeNull();

            const latest = await request(app).get(`/subscription/business/${businessId}/latest`).expect(200);
            expect(latest.body).toEqual(
                expect.objectContaining({ isDisabled: true, isActive: false, packageType: "BASIC" })
            );

            const list = await request(app).get("/subscription/businesses").expect(200);
            const entry = list.body.find((row: { business: { id: number } }) => row.business.id === businessId);
            expect(entry.isActive).toBe(false);
            expect(entry.subscription).toEqual(expect.objectContaining({ isDisabled: true }));
        });

        it("re-enables a disabled subscription", async () => {
            await prisma.businessSubscription.updateMany({
                where: { businessId },
                data: { isDisabled: true },
            });

            setCurrentAuthUser(superAdmin);

            const res = await request(app)
                .patch(`/subscription/business/${businessId}/status`)
                .send({ action: "enable" })
                .expect(200);

            expect(res.body).toEqual({ message: "Subscription enabled" });

            const row = await prisma.businessSubscription.findFirstOrThrow({ where: { businessId } });
            expect(row.isDisabled).toBe(false);

            const active = await request(app).get(`/subscription/business/${businessId}`).expect(200);
            expect(active.body).toEqual(expect.objectContaining({ packageType: "BASIC" }));
        });

        it("returns 404 when the business has no subscription", async () => {
            await prisma.businessSubscription.deleteMany({ where: { businessId } });
            setCurrentAuthUser(superAdmin);

            const res = await request(app)
                .patch(`/subscription/business/${businessId}/status`)
                .send({ action: "disable" })
                .expect(404);

            expect(res.body).toEqual({ error: "Business has no subscription" });
        });

        it("only allows super admins", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .patch(`/subscription/business/${businessId}/status`)
                .send({ action: "disable" })
                .expect(403);

            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });

    describe("POST /subscription/subscribe", () => {
        it("creates a subscription for a business as a super admin", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app)
                .post("/subscription/subscribe")
                .send({ businessId, subscriptionId: proPlanId, additionalBranches: 2 })
                .expect(201);

            expect(res.body).toEqual({ message: "Business subscribed" });

            const row = await prisma.businessSubscription.findFirstOrThrow({ where: { businessId } });

            expect(row.subscriptionId).toBe(proPlanId);
            expect(row.additionalBranches).toBe(2);
            expect(row.hqAdminLimit).toBe(50);
            expect(row.branchManagerLimit).toBe(50);
            expect(row.cashierLimit).toBe(50);
            expect(row.totalCost).toBe(4999 + 2 * 999);
        });

        it("only allows super admins", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/subscribe")
                .send({ businessId, subscriptionId: basicPlanId, additionalBranches: 0 })
                .expect(403);

            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });

    describe("POST /subscription/renew", () => {
        it("renews a business's subscription for another period", async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date(),
                    additionalBranches: 2,
                    totalCost: 1400,
                    hqAdminLimit: 25,
                    branchManagerLimit: 25,
                    cashierLimit: 25,
                    subscriptionId: proPlanId,
                    businessId,
                },
            });

            setCurrentAuthUser(hqAdmin);

            await request(app).post("/subscription/renew").send({ businessId }).expect(201);

            const rows = await prisma.businessSubscription.findMany({ where: { businessId }, orderBy: { id: "asc" } });
            expect(rows).toHaveLength(2);
            // Renewal reuses the same plan and the latest additionalBranches (2).
            expect(rows[1].subscriptionId).toBe(proPlanId);
            expect(rows[1].additionalBranches).toBe(2);
        });

        it("forbids renewing a business that was never subscribed", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app).post("/subscription/renew").send({ businessId }).expect(400);
            expect(res.body).toEqual({ error: "Business has no subscription to renew" });
        });
    });

    describe("GET /subscription/me", () => {
        it("returns HQ subscription page data for the logged-in HQ admin's own business", async () => {
            await prisma.branch.createMany({
                data: [
                    { location: "Sta. Mesa, Manila - PUP Main Campus", accountLimit: 20, businessId },
                    { location: "Pasay - G/F Mall of Asia, Seaside Blvd", accountLimit: 20, businessId },
                ],
            });
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date("2027-12-18T00:00:00.000Z"),
                    additionalBranches: 2,
                    totalCost: 10997,
                    hqAdminLimit: 20,
                    branchManagerLimit: 20,
                    cashierLimit: 50,
                    autoRenew: true,
                    subscriptionId: (await prisma.subscription.findFirstOrThrow({ where: { packageType: "ENTERPRISE" } })).id,
                    businessId,
                },
            });
            setCurrentAuthUser(hqAdmin);

            const res = await request(app).get("/subscription/me").expect(200);

            expect(res.body.business).toEqual({ id: businessId, name: "Subscriber Corp", location: "Manila" });
            expect(res.body.subscription).toEqual(
                expect.objectContaining({
                    packageType: "ENTERPRISE",
                    packageName: "Enterprise",
                    additionalBranches: 2,
                    autoRenew: true,
                    isActive: true,
                })
            );
            expect(new Date(res.body.subscription.expiresAt).toISOString()).toBe("2028-01-18T00:00:00.000Z");
            expect(res.body.branchUsage).toEqual({ usedBranches: 2, allowedBranches: 12 });
            expect(res.body.plans.map((plan: { packageType: string }) => plan.packageType)).toEqual([
                "BASIC",
                "PRO",
                "ENTERPRISE",
            ]);
            expect(res.body.branches).toHaveLength(2);
            expect(res.body.branches[0]).toEqual(expect.objectContaining({ isActive: true }));
            expect(res.body.paymentMethod).toBeNull();
        });

        it("returns subscription null when the business has no subscription", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app).get("/subscription/me").expect(200);

            expect(res.body.business.id).toBe(businessId);
            expect(res.body.subscription).toBeNull();
            expect(res.body.branchUsage).toEqual({ usedBranches: 0, allowedBranches: 0 });
            expect(res.body.plans).toHaveLength(3);
        });

        it("rejects unauthenticated requests", async () => {
            setCurrentAuthUser(null);

            const res = await request(app).get("/subscription/me").expect(401);
            expect(res.body).toEqual({ error: "User is unauthorized" });
        });

        it("forbids cashier and branch manager roles", async () => {
            setCurrentAuthUser(cashier);
            await request(app).get("/subscription/me").expect(403);

            const branchManager = await prisma.user.create({
                data: {
                    email: "sub.branchmanager@gmail.com",
                    password: await bcrypt.hash("password123", 10),
                    firstName: "Branch",
                    lastName: "Manager",
                    role: RoleType.BRANCHMANAGER,
                    businessId,
                    accountStatus: "ACTIVE",
                },
            });
            setCurrentAuthUser(branchManager);

            const res = await request(app).get("/subscription/me").expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });

        it("rejects a super admin without a business attachment", async () => {
            setCurrentAuthUser(superAdmin);

            const res = await request(app).get("/subscription/me").expect(400);
            expect(res.body).toEqual({ message: "HQ admin is not attached to a business." });
        });
    });

    describe("POST /subscription/change-plan", () => {
        it("lets an HQ admin switch their own business plan", async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date("2025-01-01T00:00:00.000Z"),
                    additionalBranches: 1,
                    totalCost: 9998,
                    hqAdminLimit: 20,
                    branchManagerLimit: 20,
                    cashierLimit: 50,
                    autoRenew: true,
                    subscriptionId: (await prisma.subscription.findFirstOrThrow({ where: { packageType: "ENTERPRISE" } })).id,
                    businessId,
                },
            });
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/change-plan")
                .send({ subscriptionId: proPlanId })
                .expect(201);

            expect(res.body).toEqual({ message: "Subscription plan updated" });

            const latest = await prisma.businessSubscription.findFirst({
                where: { businessId },
                orderBy: { dateApplied: "desc" },
                include: { subscription: true },
            });
            expect(latest?.subscription?.packageType).toBe("PRO");
            expect(latest?.additionalBranches).toBe(1);
            expect(latest?.autoRenew).toBe(true);
            expect(latest?.hqAdminLimit).toBe(50);
            expect(latest?.cashierLimit).toBe(50);
        });

        it("rejects invalid plan and missing body", async () => {
            setCurrentAuthUser(hqAdmin);

            const missing = await request(app).post("/subscription/change-plan").send({}).expect(400);
            expect(missing.body).toHaveProperty("error");

            const invalid = await request(app)
                .post("/subscription/change-plan")
                .send({ subscriptionId: 999999 })
                .expect(404);
            expect(invalid.body).toEqual({ error: "Subscription plan not found" });
        });

        it("rejects switching to a plan that cannot fit the current branches", async () => {
            await prisma.branch.createMany({
                data: [
                    { location: "Branch 1", accountLimit: 10, businessId },
                    { location: "Branch 2", accountLimit: 10, businessId },
                ],
            });
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/change-plan")
                .send({ subscriptionId: basicPlanId })
                .expect(400);

            expect(res.body.error).toContain("Selected plan allows 1 branch(es)");
            expect(res.body.error).toContain("already has 2");
        });

        it("rejects unauthenticated and forbidden roles", async () => {
            setCurrentAuthUser(null);
            await request(app).post("/subscription/change-plan").send({ subscriptionId: proPlanId }).expect(401);

            setCurrentAuthUser(cashier);
            const res = await request(app)
                .post("/subscription/change-plan")
                .send({ subscriptionId: proPlanId })
                .expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });

    describe("PATCH /subscription/me/auto-renew", () => {
        it("toggles auto-renew off and on for the HQ admin's own business", async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date("2027-12-18T00:00:00.000Z"),
                    additionalBranches: 0,
                    totalCost: 8999,
                    hqAdminLimit: 20,
                    branchManagerLimit: 20,
                    cashierLimit: 50,
                    autoRenew: true,
                    subscriptionId: (await prisma.subscription.findFirstOrThrow({ where: { packageType: "ENTERPRISE" } })).id,
                    businessId,
                },
            });
            setCurrentAuthUser(hqAdmin);

            const offRes = await request(app)
                .patch("/subscription/me/auto-renew")
                .send({ autoRenew: "false" })
                .expect(200);
            expect(offRes.body).toEqual({ message: "Auto-renew disabled" });

            const meAfterOff = await request(app).get("/subscription/me").expect(200);
            expect(meAfterOff.body.subscription.autoRenew).toBe(false);

            const onRes = await request(app)
                .patch("/subscription/me/auto-renew")
                .send({ autoRenew: "true" })
                .expect(200);
            expect(onRes.body).toEqual({ message: "Auto-renew enabled" });

            const latest = await prisma.businessSubscription.findFirst({
                where: { businessId },
                orderBy: { dateApplied: "desc" },
            });
            expect(latest?.autoRenew).toBe(true);
        });

        it("rejects invalid body, unauthenticated, and forbidden roles", async () => {
            await prisma.businessSubscription.create({
                data: {
                    dateApplied: new Date("2027-12-18T00:00:00.000Z"),
                    additionalBranches: 0,
                    totalCost: 8999,
                    hqAdminLimit: 20,
                    branchManagerLimit: 20,
                    cashierLimit: 50,
                    autoRenew: true,
                    subscriptionId: (await prisma.subscription.findFirstOrThrow({ where: { packageType: "ENTERPRISE" } })).id,
                    businessId,
                },
            });

            setCurrentAuthUser(hqAdmin);
            const bad = await request(app).patch("/subscription/me/auto-renew").send({ autoRenew: "maybe" }).expect(400);
            expect(bad.body).toHaveProperty("error");

            setCurrentAuthUser(null);
            await request(app).patch("/subscription/me/auto-renew").send({ autoRenew: "false" }).expect(401);

            setCurrentAuthUser(cashier);
            const res = await request(app)
                .patch("/subscription/me/auto-renew")
                .send({ autoRenew: "false" })
                .expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });

        it("returns not found when the business has no subscription", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .patch("/subscription/me/auto-renew")
                .send({ autoRenew: "false" })
                .expect(404);
            expect(res.body).toEqual({ error: "Business has no subscription" });
        });
    });

    describe("Payment method (HQ admin, own business)", () => {
        it("saves a payment method and returns it from /subscription/me", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/me/payment-method")
                .send({
                    cardHolderName: "Juan Dela Cruz",
                    cardNumber: "4111 1111 1111 4242",
                    expirationDate: "12/28",
                    billingEmail: "billing@example.com",
                    isDefault: "true",
                })
                .expect(201);

            expect(res.body).toEqual({ message: "Payment method saved" });

            const stored = await prisma.businessPaymentMethod.findUniqueOrThrow({ where: { businessId } });
            expect(stored.cardHolderName).toBe("Juan Dela Cruz");
            expect(stored.cardLast4).toBe("4242");
            expect(stored.expirationDate).toBe("12/28");
            expect(stored.billingEmail).toBe("billing@example.com");
            expect(stored.isDefault).toBe(true);
            expect((stored as Record<string, unknown>).cvv).toBeUndefined();
            expect((stored as Record<string, unknown>).cardNumber).toBeUndefined();

            const me = await request(app).get("/subscription/me").expect(200);
            expect(me.body.paymentMethod).toEqual(
                expect.objectContaining({
                    cardHolderName: "Juan Dela Cruz",
                    cardLast4: "4242",
                    expirationDate: "12/28",
                    billingEmail: "billing@example.com",
                    isDefault: true,
                })
            );

            const fetched = await request(app).get("/subscription/me/payment-method").expect(200);
            expect(fetched.body).toEqual(
                expect.objectContaining({
                    cardHolderName: "Juan Dela Cruz",
                    cardLast4: "4242",
                    expirationDate: "12/28",
                    billingEmail: "billing@example.com",
                    isDefault: true,
                })
            );
        });

        it("updates an existing payment method without storing CVV", async () => {
            await prisma.businessPaymentMethod.create({
                data: {
                    cardHolderName: "Old Name",
                    cardLast4: "1111",
                    expirationDate: "01/27",
                    billingEmail: "old@example.com",
                    isDefault: true,
                    businessId,
                },
            });
            setCurrentAuthUser(hqAdmin);

            await request(app)
                .post("/subscription/me/payment-method")
                .send({
                    cardHolderName: "New Name",
                    cardNumber: "5500000000000004",
                    expirationDate: "05/29",
                    billingEmail: "new@example.com",
                    isDefault: "false",
                    cvv: "123",
                })
                .expect(201);

            const rows = await prisma.businessPaymentMethod.findMany({ where: { businessId } });
            expect(rows).toHaveLength(1);
            expect(rows[0]).toEqual(
                expect.objectContaining({
                    cardHolderName: "New Name",
                    cardLast4: "0004",
                    expirationDate: "05/29",
                    billingEmail: "new@example.com",
                    isDefault: false,
                })
            );
            expect((rows[0] as Record<string, unknown>).cvv).toBeUndefined();
        });

        it("rejects invalid payment method data", async () => {
            setCurrentAuthUser(hqAdmin);

            const res = await request(app)
                .post("/subscription/me/payment-method")
                .send({
                    cardHolderName: "",
                    cardNumber: "123",
                    expirationDate: "13/99",
                    billingEmail: "not-an-email",
                    isDefault: "true",
                })
                .expect(400);

            expect(res.body).toHaveProperty("error");
            expect(await prisma.businessPaymentMethod.count({ where: { businessId } })).toBe(0);
        });

        it("rejects unauthenticated and forbidden roles", async () => {
            const payload = {
                cardHolderName: "Juan Dela Cruz",
                cardNumber: "4111111111114242",
                expirationDate: "12/28",
                billingEmail: "billing@example.com",
                isDefault: "true",
            };

            setCurrentAuthUser(null);
            await request(app).post("/subscription/me/payment-method").send(payload).expect(401);

            setCurrentAuthUser(cashier);
            const res = await request(app).post("/subscription/me/payment-method").send(payload).expect(403);
            expect(res.body).toEqual({ message: "Forbidden: Insufficient access level" });
        });
    });
});