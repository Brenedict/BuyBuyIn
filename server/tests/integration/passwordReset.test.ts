import request from "supertest";
import bcrypt from "bcryptjs";
import { jest, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";

import { RoleType } from "@buybuyin/shared/prisma/enums";
import type { AccountStatusType } from "@buybuyin/shared/prisma/enums";

import registrationRouter from "../../src/routes/registration.route";
import prisma from "../../src/config/prisma.config";
import EmailService from "../../src/service/email.service";
import { app } from "../../jest.integration";

import { resetDatabase } from "../helpers/database.helper";

jest.mock("../../src/service/email.service", () => ({
    __esModule: true,
    default: {
        sendPasswordResetEmail: jest.fn(),
    },
}));

const emailServiceMock = jest.mocked(EmailService);
const RESET_TOKEN = "password-reset-token";
const OLD_PASSWORD = "oldPassword123";
const NEW_PASSWORD = "newPassword123";

let passwordHash = "";

async function seedActiveUser(email = "reset.request@gmail.com") {
    return prisma.user.create({
        data: {
            email,
            password: passwordHash,
            firstName: "Reset",
            lastName: "User",
            role: RoleType.HQADMIN,
            accountStatus: "ACTIVE",
        },
    });
}

async function seedTokenUser(
    expiresAt = new Date(Date.now() + 60 * 60 * 1000),
    accountStatus: AccountStatusType = "ACTIVE"
) {
    return prisma.user.create({
        data: {
            email: "reset.user@gmail.com",
            password: passwordHash,
            firstName: "Reset",
            lastName: "User",
            role: RoleType.HQADMIN,
            accountStatus,
            resetToken: RESET_TOKEN,
            resetTokenExpiresAt: expiresAt,
        },
    });
}

describe("Password reset routes", () => {
    app.use("/registration", registrationRouter);

    beforeAll(async () => {
        passwordHash = await bcrypt.hash(OLD_PASSWORD, 10);
    });

    beforeEach(async () => {
        await resetDatabase();
        emailServiceMock.sendPasswordResetEmail.mockClear();
        emailServiceMock.sendPasswordResetEmail.mockResolvedValue(true);
    });

    describe("POST /registration/forgot-password", () => {
        it("sends a reset link and stores the token for an active account", async () => {
            const user = await seedActiveUser();

            const res = await request(app)
                .post("/registration/forgot-password")
                .send({ email: user.email })
                .expect(200);

            expect(res.body).toEqual({
                message: "If an account with that email exists, a password reset link has been sent.",
            });

            expect(emailServiceMock.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

            const [tokenArg, fullNameArg, emailArg] = emailServiceMock.sendPasswordResetEmail.mock.calls[0] ?? [];
            expect(typeof tokenArg).toBe("string");
            expect((tokenArg as string).length).toBeGreaterThan(63);
            expect(fullNameArg).toBe("Reset User");
            expect(emailArg).toBe(user.email);

            const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

            expect(stored.resetToken).toBe(tokenArg);
            expect(stored.resetTokenExpiresAt).not.toBeNull();
            expect((stored.resetTokenExpiresAt as Date).getTime()).toBeGreaterThan(Date.now());
        });

        it("responds generically for an unknown email and does not send an email", async () => {
            const res = await request(app)
                .post("/registration/forgot-password")
                .send({ email: "unknown@gmail.com" })
                .expect(200);

            expect(res.body).toEqual({
                message: "If an account with that email exists, a password reset link has been sent.",
            });

            expect(emailServiceMock.sendPasswordResetEmail).not.toHaveBeenCalled();
        });

        it.each(["UNVERIFIED", "DEACTIVATED"] as const)(
            "responds generically and does not send an email for %s accounts",
            async (accountStatus) => {
                await seedTokenUser(undefined, accountStatus);

                const res = await request(app)
                    .post("/registration/forgot-password")
                    .send({ email: "reset.user@gmail.com" })
                    .expect(200);

                expect(res.body).toEqual({
                    message: "If an account with that email exists, a password reset link has been sent.",
                });

                expect(emailServiceMock.sendPasswordResetEmail).not.toHaveBeenCalled();
            }
        );

        it("rejects an invalid email address", async () => {
            const res = await request(app)
                .post("/registration/forgot-password")
                .send({ email: "not-an-email" })
                .expect(400);

            expect(res.body).toHaveProperty("error");
        });
    });

    describe("GET /registration/reset-password/verify", () => {
        it("returns the masked email for a valid token", async () => {
            await seedTokenUser();

            const res = await request(app)
                .get("/registration/reset-password/verify")
                .query({ token: RESET_TOKEN })
                .expect(200);

            expect(res.body).toEqual({ email: "r****r@gmail.com", isTokenExpired: false });
        });

        it("rejects a missing token", async () => {
            const res = await request(app).get("/registration/reset-password/verify").expect(400);

            expect(res.body).toEqual({ message: "Invalid or missing reset link." });
        });

        it("rejects an unknown token", async () => {
            const res = await request(app)
                .get("/registration/reset-password/verify")
                .query({ token: "unknown-token" })
                .expect(401);

            expect(res.body).toEqual({ message: "Invalid link." });
        });

        it("rejects an expired token", async () => {
            await seedTokenUser(new Date(Date.now() - 60 * 1000));

            const res = await request(app)
                .get("/registration/reset-password/verify")
                .query({ token: RESET_TOKEN })
                .expect(401);

            expect(res.body).toEqual({ message: "Expired link." });
        });
    });

    describe("POST /registration/reset-password", () => {
        it("sets the new password and clears the reset token", async () => {
            const user = await seedTokenUser();

            const res = await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
                .expect(200);

            expect(res.body).toEqual({ message: "Password reset successfully." });

            const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

            expect(await bcrypt.compare(NEW_PASSWORD, stored.password)).toBe(true);
            expect(await bcrypt.compare(OLD_PASSWORD, stored.password)).toBe(false);
            expect(stored.resetToken).toBeNull();
            expect(stored.resetTokenExpiresAt).toBeNull();
        });

        it("invalidates the reset link after it is used", async () => {
            await seedTokenUser();

            await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
                .expect(200);

            await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: "anotherPassword123", confirmPassword: "anotherPassword123" })
                .expect(401);
        });

        it("rejects mismatched passwords without updating the account", async () => {
            const user = await seedTokenUser();

            const res = await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: NEW_PASSWORD, confirmPassword: "differentPassword123" })
                .expect(400);

            expect(res.body).toHaveProperty("error");

            const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

            expect(await bcrypt.compare(OLD_PASSWORD, stored.password)).toBe(true);
            expect(stored.resetToken).toBe(RESET_TOKEN);
        });

        it("rejects a password shorter than eight characters", async () => {
            await seedTokenUser();

            const res = await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: "short", confirmPassword: "short" })
                .expect(400);

            expect(res.body).toHaveProperty("error");
        });

        it("rejects an unknown token", async () => {
            const res = await request(app)
                .post("/registration/reset-password")
                .query({ token: "unknown-token" })
                .send({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
                .expect(401);

            expect(res.body).toEqual({ message: "Invalid link." });
        });

        it("rejects an expired token and keeps the password unchanged", async () => {
            const user = await seedTokenUser(new Date(Date.now() - 60 * 1000));

            const res = await request(app)
                .post("/registration/reset-password")
                .query({ token: RESET_TOKEN })
                .send({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
                .expect(401);

            expect(res.body).toEqual({ message: "Expired link." });

            const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

            expect(await bcrypt.compare(OLD_PASSWORD, stored.password)).toBe(true);
            expect(stored.resetToken).toBe(RESET_TOKEN);
        });
    });
});
