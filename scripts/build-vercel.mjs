// ==============================================================
/**
 * Description: Bundles the Express server into a single ESM file for Vercel.
 * Vercel transpiles TypeScript files individually and does not bundle ESM
 * applications, so extensionless relative imports and the generated Prisma
 * client (.ts imports) would fail at runtime. esbuild inlines all first-party
 * code (including the @buybuyin/shared workspace) and leaves real node_modules
 * external so Vercel can trace and ship them.
 */
// ==============================================================

import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

await build({
    entryPoints: [path.join(rootDir, "server", "src", "app.ts")],
    outfile: path.join(rootDir, "api", "index.js"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    sourcemap: "inline",
    logLevel: "info",
    plugins: [
        {
            name: "external-node-modules",
            setup(build) {
                build.onResolve({ filter: /.*/ }, (args) => {
                    const importPath = args.path;

                    // Bundle relative imports, absolute paths, and the workspace package.
                    if (importPath.startsWith(".") || path.isAbsolute(importPath)) return undefined;
                    if (importPath.startsWith("@buybuyin/")) return undefined;

                    // Everything else (node builtins and npm packages) stays external.
                    return { path: importPath, external: true };
                });
            },
        },
    ],
});

console.log("Built the Vercel function bundle at api/index.js");
