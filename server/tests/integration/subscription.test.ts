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
});