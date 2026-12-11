/// <reference types="vitest/config" />
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const FALLBACK_API_URL = "http://localhost:3000/api/v1";

// More information at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const apiUrl = process.env.VITE_API_URL || env.VITE_API_URL || FALLBACK_API_URL;
    const isLocalApi = /localhost|127\.0\.0\.1/.test(apiUrl);
    const apiTarget = new URL(apiUrl, FALLBACK_API_URL);

    return {
        plugins: [
            react(),
            babel({
                presets: [reactCompilerPreset()],
            }),
            tailwindcss(),
            VitePWA({
                registerType: "autoUpdate",
                includeAssets: ["favicon.svg", "icons.svg"],
                manifest: {
                    name: "BuyBuyIn",
                    short_name: "BuyBuyIn",
                    description: "BuyBuyIn POS and inventory app",
                    theme_color: "#ffffff",
                    background_color: "#ffffff",
                    display: "standalone",
                    start_url: "/",
                    scope: "/",
                    icons: [
                        {
                            src: "/favicon.svg",
                            sizes: "any",
                            type: "image/svg+xml",
                            purpose: "any",
                        },
                    ],
                },
                workbox: {
                    // Include wasm so sqlite-wasm can load during an offline reload.
                    globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,wasm}"],
                    navigateFallback: "/index.html",
                    navigateFallbackDenylist: [/^\/api\//],
                    runtimeCaching: [
                        {
                            // POS snapshot: prefer network, fall back to cached response for offline reload/bootstrap.
                            urlPattern: ({ url, request }) =>
                                request.method === "GET" && url.pathname === "/api/v1/pos",
                            handler: "NetworkFirst",
                            options: {
                                cacheName: "api-pos-snapshot",
                                networkTimeoutSeconds: 5,
                                cacheableResponse: {
                                    statuses: [0, 200],
                                },
                            },
                        },
                        {
                            // Cache same-origin static assets (including bundled wordmark/images/fonts) for offline reloads.
                            urlPattern: ({ request, sameOrigin }) =>
                                sameOrigin && ["image", "font"].includes(request.destination),
                            handler: "CacheFirst",
                            options: {
                                cacheName: "static-assets",
                                expiration: {
                                    maxEntries: 120,
                                    maxAgeSeconds: 60 * 60 * 24 * 30,
                                },
                                cacheableResponse: {
                                    statuses: [0, 200],
                                },
                            },
                        },
                    ],
                },
                devOptions: {
                    enabled: false,
                },
            }),
            {
                name: "log-api-connection",
                configureServer() {
                    console.log(
                        `\nConnected to the ${isLocalApi ? "\x1b[31mLOCAL" : "\x1b[32mPRODUCTION"}\x1b[0m API (${apiUrl})`
                    );
                },
            },
        ],
        optimizeDeps: {
            exclude: ["@sqlite.org/sqlite-wasm"],
        },
        build: {
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        if (!id.includes("node_modules")) return;

                        if (id.includes("chart.js") || id.includes("react-chartjs-2")) {
                            return "vendor-charts";
                        }

                        if (
                            id.includes("@mui/") ||
                            id.includes("@emotion/react") ||
                            id.includes("@emotion/styled")
                        ) {
                            return "vendor-mui";
                        }

                        if (
                            id.includes("/node_modules/react/") ||
                            id.includes("/node_modules/react-dom/") ||
                            id.includes("/node_modules/react-router") ||
                            id.includes("/node_modules/scheduler/")
                        ) {
                            return "vendor-react";
                        }
                    },
                },
            },
        },
        test: {
            environment: "jsdom",
        },
        server: {
            headers: {
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Embedder-Policy": "require-corp",
            },
            proxy: {
                "/api/v1": {
                    target: apiTarget.origin,
                    changeOrigin: true,
                    secure: apiTarget.protocol === "https:",
                },
            },
        },
        preview: {
            headers: {
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Embedder-Policy": "require-corp",
            },
        },
    };
});
