import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@buybuyin/shared/prisma/client";

const connectionString =
    process.env.NODE_ENV === "test"
        ? process.env.TEST_DATABASE_URL
        : process.env.NODE_ENV === "production"
          ? process.env.PROD_DATABASE_URL
          : process.env.DATABASE_URL;

// Keep the per-instance pool small: on Vercel every warm function instance keeps
// its own pool, and Supabase enforces connection limits.
const pool = new Pool({ connectionString, max: 1 });

// Releases idle connections before Vercel suspends the function instance.
if (process.env.VERCEL) {
    void import("@vercel/functions").then(({ attachDatabasePool }) => {
        attachDatabasePool(pool);
    });
}

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({
    errorFormat: "pretty",
    adapter,
    log: [
        {
            emit: "stdout",
            level: "error",
        },
        {
            emit: "stdout",
            level: "warn",
        },
    ],
});

export default prisma;
