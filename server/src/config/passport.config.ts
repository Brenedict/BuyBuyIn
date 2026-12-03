import type { Request } from "express";
import passport from "passport";
import passportJwt from "passport-jwt";
import { Strategy as LocalStrategy, type VerifyFunction } from "passport-local";

import env from "./env.config";
import UserModel from "../models/user.model";
import HashUtil from "../utils/hash.util";
import SubscriptionService from "../service/subscription.service";

const verifyLocal: VerifyFunction = async (email, password, done) => {
    try {
        const user = await UserModel.getByEmail(email);

        if (!user) return done(null, false, { message: "Invalid email or password" });

        // Checks if account is already verified via SMTP registration link
        if (user.accountStatus === "UNVERIFIED") return done(null, false, { message: "The email is unverified" });

        // Deactivated accounts (via the Manage action) are barred from logging back in
        if (user.accountStatus === "DEACTIVATED") return done(null, false, { message: "The account is deactivated" });

        const passwordMatches = await HashUtil.comparePassword(password, user.password);
        if (!passwordMatches) return done(null, false, { message: "Invalid email or password" });

        // SUPER ADMINs (the platform owner) hold no business, so they are exempt. Every other
        // account belongs to a business, which must hold an active (non-expired) subscription to operate.
        if (user.businessId) {
            const activeSubscription = await SubscriptionService.getActiveSubscriptionForBusiness(user.businessId);
            if (!activeSubscription) {
                return done(null, false, { message: "Business subscription is expired or inactive" });
            }
        }

        return done(null, user);
    } catch (error) {
        return done(error, false);
    }
};

passport.use(new LocalStrategy({ usernameField: "email", passwordField: "password" }, verifyLocal));

const verifyJwt: passportJwt.VerifyCallback = async (payload, done) => {
    try {
        const userId = Number(payload.sub);
        if (!Number.isInteger(userId)) return done(null, false);

        const user = await UserModel.getById(userId);
        if (!user) return done(null, false);

        return done(null, user);
    } catch (error) {
        return done(error);
    }
};

passport.use(
    "jwt-access",
    new passportJwt.Strategy(
        {
            jwtFromRequest: passportJwt.ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: env.JWT_ACCESS_SECRET,
        },
        verifyJwt
    )
);

passport.use(
    "jwt-refresh",
    new passportJwt.Strategy(
        {
            jwtFromRequest: (req: Request) => req.cookies?.refreshToken ?? null,
            secretOrKey: env.JWT_REFRESH_SECRET,
        },
        verifyJwt
    )
);

export default passport;
