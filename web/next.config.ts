import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Share the repo-root .env (DATABASE_URL) with the worker and db scripts.
try {
  process.loadEnvFile("../.env");
} catch {
  // No root .env: rely on the environment (e.g. in CI or production).
}

// Content Security Policy for every page except /embed/* (which sets its own).
// Everything the site loads is same-origin (fonts are self-hosted by next/font),
// so default-src 'self' holds. Inline scripts stay allowed because the pages are
// prerendered (a per-request nonce would force dynamic rendering); the theme
// script and Next.js's own bootstrap are inline. Dev needs eval for React's
// error overlays; Vercel preview deployments load the vercel.live toolbar.
const isDev = process.env.NODE_ENV === "development";
const isPreview = process.env.VERCEL_ENV === "preview";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${isPreview ? " https://vercel.live" : ""}`,
  `style-src 'self' 'unsafe-inline'${isPreview ? " https://vercel.live" : ""}`,
  `img-src 'self' data: blob:${isPreview ? " https://vercel.live https://vercel.com" : ""}`,
  `font-src 'self'${isPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self'${isPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
  // 'self': the Developers page previews the /embed card in an iframe.
  `frame-src 'self'${isPreview ? " https://vercel.live" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  // npm workspace: trace files from the repo root, so the server functions on
  // Vercel include packages/db and packages/zcash.
  outputFileTracingRoot: fileURLToPath(new URL("..", import.meta.url)),
  // /api/evidence reads screenshots from disk at request time; ship them with
  // that function (Vercel functions only see traced files, not public/).
  // The NU7 share cards read their fonts from disk the same way.
  outputFileTracingIncludes: {
    "/api/evidence/*": ["./public/evidence/**/*"],
    "/nu7/card": ["./assets/fonts/**/*"],
    // Board and service link previews: Geist, and the service logos drawn on the card.
    "/opengraph-image": ["./assets/fonts/**/*"],
    "/testnet/opengraph-image": ["./assets/fonts/**/*"],
    "/services/[slug]/opengraph-image": ["./assets/fonts/**/*", "./public/service-icons/**/*"],
    "/testnet/services/[slug]/opengraph-image": ["./assets/fonts/**/*", "./public/service-icons/**/*"],
  },
  // Form-check screenshots are up to 4 MB (checked again in lib/form-check.ts);
  // the rest is room for the other fields and multipart overhead.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async headers() {
    return [
      {
        // Every response: no MIME sniffing, no full URLs leaked to other sites, and
        // no browser features the site never uses (camera, microphone, location,
        // payment, USB). Routes below add their own stricter rules.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
      {
        // Only the embeddable card (/embed/*, which sets its own headers) may be
        // framed by other sites; every other page, forms included, may not, and
        // every other page gets the full CSP above.
        source: "/((?!embed/).*)",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        // Service logos are third-party files served from our origin: never let one
        // run script or load anything, even if opened directly.
        // Their names carry no hash, so cache for a day and refresh in the background.
        source: "/service-icons/:file*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        // Uploaded form-check screenshots: same treatment, they are images only.
        source: "/evidence/:file*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
