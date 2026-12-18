import type { NextConfig } from "next";
import { legacyRedirects } from "./config/redirects";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
let canonicalHost = "";
let apexHost = "";
try {
  const parsed = new URL(siteUrl);
  canonicalHost = parsed.hostname;
  if (canonicalHost.startsWith("www.")) {
    apexHost = canonicalHost.slice(4);
  }
} catch {
  // Ignore invalid URL during initial setup
}

const nextConfig: NextConfig = {
  distDir: process.env.SITE_BUILD_DIR || ".next",
  output: "standalone",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // Allow Cloudflare edge caching on public marketing & blog documents
        source: "/((?!api|_next|contact|inquiry).*)",
        missing: [
          { type: "header", key: "rsc" },
          { type: "header", key: "cookie" },
        ],
        headers: [
          { key: "Cloudflare-CDN-Cache-Control", value: "public, max-age=120, stale-while-revalidate=3600" },
        ],
      },
    ];
  },
  async redirects() {
    const rules = [
      {
        source: "/en",
        destination: "/",
        statusCode: 301,
        missing: [{ type: "query" as const, key: "_internal_locale" }],
      },
      {
        source: "/en/:path+",
        destination: "/:path+",
        statusCode: 301,
        missing: [{ type: "query" as const, key: "_internal_locale" }],
      },
      ...legacyRedirects,
    ];

    if (apexHost && canonicalHost && apexHost !== canonicalHost) {
      rules.unshift({
        source: "/:path*",
        has: [{ type: "host" as const, value: apexHost }],
        destination: `https://${canonicalHost}/:path*`,
        statusCode: 301,
      } as never);
    }

    return rules;
  },
};

export default nextConfig;
