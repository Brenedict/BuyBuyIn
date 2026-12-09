// General Imports
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import env from "./config/env.config";

// Routes
import registrationRoutes from "./routes/registration.route";
import authRoutes from "./routes/auth.route";
import userRoutes from "./routes/user.routes";
import productRoutes from "./routes/product.route";
import supplierRoutes from "./routes/supplier.route";
import branchInventoryRoutes from "./routes/branchInventory.route";
import transactionRoutes from "./routes/transaction.route";
import branchWideOfferRoutes from "./routes/branchWideOffer.route";
import dashboardRoutes from "./routes/dashboard.route";

// Middlewares
import handleShutdown from "./middlewares/shutdown.middleware";
import errorMiddleware from "./middlewares/error.middleware";

// Initializers
const app = express();
const port = env.PORT;

const databaseUrl = env.NODE_ENV === "test" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
const isLocalDatabase = /localhost|127\.0\.0\.1/.test(databaseUrl ?? "");

const server = app.listen(port, () => {
    console.log(`\nConnected to the ${isLocalDatabase ? "\x1b[31mLOCAL" : "\x1b[32mPRODUCTION"}\x1b[0m database`);
    console.log(`\nServer is listening on port ${port}`);
});

// ----------------- SERVER MIDDLEWARES ------------------------------

// Form and Json submission request config

// Make req.query mutable like body
app.use((req, _res, next) => {
    Object.defineProperty(req, "query", {
        ...Object.getOwnPropertyDescriptor(req, "query"),
        value: req.query,
        writable: true,
    });
    next();
});

// Parse HTML Form to Object
app.use(express.urlencoded({ extended: true }));

// Enable CORS for all routes and origins
app.use(
    cors({
        origin: env.FRONTEND_URL,
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// Automatically parses body string to a json
app.use(express.json());

// Middleware logger
app.use(morgan("combined"));

// Middleware for cookies
app.use(cookieParser());

// --------------------- SERVER ROUTES --------------------------------

app.use("/api/v1/registration", registrationRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/product", productRoutes);
app.use("/api/v1/supplier", supplierRoutes);
app.use("/api/v1/branch-inventory", branchInventoryRoutes);
app.use("/api/v1/transaction", transactionRoutes);
app.use("/api/v1/branch-wide-offers", branchWideOfferRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

app.use(errorMiddleware.notFoundError);
app.use(errorMiddleware.internalError);

// --------------------- SERVER EXIT ----------------------------------

process.on("SIGINT", () => handleShutdown(server, "SIGINT"));
process.on("SIGTERM", () => handleShutdown(server, "SIGTERM"));
