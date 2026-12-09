// Placeholder entrypoint so Vercel detects the API function before the build.
// The real bundle is generated here by scripts/build-vercel.mjs during the Vercel build.
export default function handler(_req, res) {
    res.status(503).json({ message: "The Vercel API bundle has not been built." });
}
