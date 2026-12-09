// General Imports
import app from "./app";
import env from "./config/env.config";

// Middlewares
import handleShutdown from "./middlewares/shutdown.middleware";

// Initializers
const port = env.PORT;

const databaseUrl = env.NODE_ENV === "test" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
const isLocalDatabase = /localhost|127\.0\.0\.1/.test(databaseUrl ?? "");

const server = app.listen(port, () => {
    console.log(`\nConnected to the ${isLocalDatabase ? "\x1b[31mLOCAL" : "\x1b[32mPRODUCTION"}\x1b[0m database`);
    console.log(`\nServer is listening on port ${port}`);
});

// --------------------- SERVER EXIT ----------------------------------

process.on("SIGINT", () => handleShutdown(server, "SIGINT"));
process.on("SIGTERM", () => handleShutdown(server, "SIGTERM"));
