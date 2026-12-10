import request from "supertest";
import bcrypt from "bcryptjs";
import { jest, beforeEach, expect, describe, it } from "@jest/globals";

import { RoleType } from "@buybuyin/shared/prisma/enums";
import authRouter from "../../src/routes/auth.route";
import prisma from "../../src/config/prisma.config";
import { app } from "../../jest.integration";

import { mockUser } from "../fixtures/user.fixture";

// Use the original passport middleware
jest.unmock("../../src/middlewares/passport.middleware");

describe("Auth routes", () => {
    app.use("/auth", authRouter);

    beforeEach(async () => {
        const hashedUser = { ...mockUser, password: await bcrypt.hash(mockUser.password, 10) };
        await prisma.$transaction([prisma.user.deleteMany(), prisma.user.create({ data: hashedUser })]);
    });

    describe("POST /auth/login", () => {
        it("returns access token & sets refresh cookie", async () => {
            const res = await request(app)
                .post("/auth/login")
                .send({ email: "johndoe@gmail.com", password: "password123" })
                .expect(200)
                .expect("Content-Type", /json/);

            expect(res.body).toHaveProperty("accessToken");
            expect(typeof res.body.accessToken).toBe("string");

            expect(res.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=/);
            expect(res.headers["set-cookie"]?.[0]).toContain("HttpOnly");
        });

        it("returns status 401 on incorrect email", (done) => {
            request(app)
                .post("/auth/login")
                .send({ email: "janedoe@gmail.com", password: "password123" })
                .expect(401, done);
        });

        it("returns status 401 on incorrect password", (done) => {
            request(app)
                .post("/auth/login")
                .send({ email: "johndoe@gmail.com", password: "passworddddd" })
                .expect(401, done);
        });
    });

    describe("POST /auth/login subscription gating", () => {
        const loginBody = (email: string) => ({ email, password: "password123" });

        const seedBusinessUser = async (email: string, withSubscription: "active" | "expired" | "none") => {
            const business = await prisma.business.create({ data: { name: `Biz ${email}`, location: "Manila" } });

            if (withSubscription !== "none") {
                const plan =
                    (await prisma.subscription.findFirst({ where: { packageType: "BASIC" } })) ??
                    (await prisma.subscription.create({
                        data: {
                            packageType: "BASIC",
                            packageName: "Basic",
                            numberBranches: 1,
                            baseCost: 1999,
                            additionalBranchCost: 999,
                            duration: 1,
                            hqAdminAccountLimit: 10,
                            branchManagerAccountLimit: 10,
                            cashierAccountLimit: 10,
                            isBase: true,
                        },
                    }));
                const dateApplied =
                    withSubscription === "expired"
                        ? new Date(Date.now() - 1000 * 60 * 60 * 24 * 60) // ~2 months ago, exceeds 1-month duration
                        : new Date();
                await prisma.businessSubscription.create({
                    data: {
                        dateApplied,
                        additionalBranches: 0,
                        totalCost: 1999,
                        hqAdminLimit: 10,
                        branchManagerLimit: 10,
                        cashierLimit: 10,
                        subscriptionId: plan.id,
                        businessId: business.id,
                    },
                });
            }

            await prisma.user.create({
                data: {
                    email,
                    password: await bcrypt.hash("password123", 10),
                    firstName: "Gate",
                    lastName: "User",
                    role: RoleType.HQADMIN,
                    businessId: business.id,
                    accountStatus: "ACTIVE",
                },
            });
        };

        it("allows login for an account whose business has an active subscription", async () => {
            await seedBusinessUser("active.sub@gmail.com", "active");

            const res = await request(app)
                .post("/auth/login")
                .send(loginBody("active.sub@gmail.com"))
                .expect(200);

            expect(res.body).toHaveProperty("accessToken");
        });

        it("blocks login when the business subscription has expired", async () => {
            await seedBusinessUser("expired.sub@gmail.com", "expired");

            const res = await request(app)
                .post("/auth/login")
                .send(loginBody("expired.sub@gmail.com"))
                .expect(401);

            expect(res.body.message).toBe("Business subscription is expired or inactive");
        });

        it("blocks login when the business has no subscription", async () => {
            await seedBusinessUser("nosub.sub@gmail.com", "none");

            const res = await request(app)
                .post("/auth/login")
                .send(loginBody("nosub.sub@gmail.com"))
                .expect(401);

            expect(res.body.message).toBe("Business subscription is expired or inactive");
        });
    });

    describe("POST /auth/refresh", () => {
        it("returns new access token & refresh cookie", async () => {
            const loginRes = await request(app)
                .post("/auth/login")
                .send({ email: "johndoe@gmail.com", password: "password123" })
                .expect(200);

            const refreshCookie = loginRes.headers["set-cookie"]?.[0];
            expect(refreshCookie).toBeDefined();

            const res = await request(app)
                .post("/auth/refresh")
                .set("Cookie", refreshCookie as string)
                .expect(200)
                .expect("Content-Type", /json/);

            expect(res.body).toHaveProperty("accessToken");
            expect(res.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=/);
            expect(res.headers["set-cookie"]?.[0]).toContain("HttpOnly");
        });

        it("returns status 401 when we dont have refresh cookie", (done) => {
            request(app).post("/auth/refresh").expect(401, done);
        });
    });

    describe("POST /auth/logout", () => {
        it("clears the refresh cookie", async () => {
            const loginRes = await request(app)
                .post("/auth/login")
                .send({ email: "johndoe@gmail.com", password: "password123" })
                .expect(200);

            const accessToken = loginRes.body.accessToken;
            const refreshCookie = loginRes.headers["set-cookie"]?.[0];

            const res = await request(app)
                .post("/auth/logout")
                .set("Authorization", `Bearer ${accessToken}`)
                .set("Cookie", refreshCookie as string)
                .expect(200)
                .expect("Content-Type", /json/);

            expect(res.body.message).toBe("Logged out successfully");
            expect(res.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=;/);
        });
    });

    describe("GET /auth/protected", () => {
        it("accepts user when theres access token", async () => {
            const loginRes = await request(app)
                .post("/auth/login")
                .send({ email: "johndoe@gmail.com", password: "password123" })
                .expect(200);

            const accessToken = loginRes.body.accessToken;

            const res = await request(app)
                .get("/auth/protected")
                .set("Authorization", `Bearer ${accessToken}`)
                .expect(200)
                .expect("Content-Type", /json/);

            expect(res.body).toEqual({ message: "Authentication passed" });
        });

        it("returns status 401 when we dont have access token", (done) => {
            request(app).get("/auth/protected").expect(401, done);
        });
    });
});
