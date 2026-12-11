// General Imports
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import env from "./config/env.config";

// Routes
import healthRoutes from "./routes/health.route";
import registrationRoutes from "./routes/registration.route";
import authRoutes from "./routes/auth.route";
import userRoutes from "./routes/user.routes";
import productRoutes from "./routes/product.route";
import supplierRoutes from "./routes/supplier.route";
import categoryRoutes from "./routes/category.route";
import branchInventoryRoutes from "./routes/branchInventory.route";
import transactionRoutes from "./routes/transaction.route";
import branchWideOfferRoutes from "./routes/branchWideOffer.route";
import dashboardRoutes from "./routes/dashboard.route";
import subscriptionRoutes from "./routes/subscription.route";
import posSnapshotRoutes from "./routes/posSnapshot.route";

// Middlewares
import errorMiddleware from "./middlewares/error.middleware";

// Initializers
const app = express();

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

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/registration", registrationRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/product", productRoutes);
app.use("/api/v1/supplier", supplierRoutes);
app.use("/api/v1/category", categoryRoutes);
app.use("/api/v1/branch-inventory", branchInventoryRoutes);
app.use("/api/v1/transaction", transactionRoutes);
app.use("/api/v1/branch-wide-offers", branchWideOfferRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/subscription", subscriptionRoutes);
app.use("/api/v1/pos", posSnapshotRoutes);

app.use(errorMiddleware.notFoundError);
app.use(errorMiddleware.internalError);

export default app;
