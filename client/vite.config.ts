/// <reference types="vitest/config" />
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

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
            {
                name: "log-api-connection",
                configureServer() {
                    console.log(
                        `\nConnected to the ${isLocalApi ? "\x1b[31mLOCAL" : "\x1b[32mPRODUCTION"}\x1b[0m API (${apiUrl})`
                    );
                },
            },
        ],
        test: {
            environment: "jsdom",
        },
        server: {
            proxy: {
                "/api/v1": {
                    target: apiTarget.origin,
                    changeOrigin: true,
                    secure: apiTarget.protocol === "https:",
                },
            },
        },
    };
});
