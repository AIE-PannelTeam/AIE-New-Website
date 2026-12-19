import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : "";

/**
 * Content Security Policy.
 * Pages stay statically generated, so we cannot use per-request nonces here;
 * 'unsafe-inline' for scripts is needed for Next's inline bootstrap. Revisit
 * (nonce via proxy) only for admin/portal routes, which are dynamic anyway.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  `media-src 'self'${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "font-src 'self'",
  `connect-src 'self'${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}`,
  "frame-src https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** Old static-site URLs -> new routes (301). Browsers keep the #hash, so
 *  /coaching.html#engg lands on /programs#engg and the Programs page opens that tab. */
const legacyRedirects: Array<[string, string]> = [
  ["/index.html", "/"],
  ["/about.html", "/about"],
  ["/gallery.html", "/campus"],
  ["/courses.html", "/skills"],
  ["/coaching.html", "/programs"],
  ["/instructor.html", "/about#faculty"],
  ["/contact.html", "/admission"],
  ["/contaact.html", "/admission"],
  ["/career.html", "/careers"],
];

const nextConfig: NextConfig = {
  // e2e fixture builds go to their own folder so test data never reaches .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  // On Vercel, Supabase photos go through the image optimizer (resized WebP, cached at the edge).
  // Elsewhere (local builds on NAT64 networks) they load straight from Storage: see src/lib/images.ts.
  env: { AIE_OPTIMIZE_IMAGES: process.env.VERCEL ? "1" : "0" },
  images: {
    // WebP only: AVIF is a little smaller but much slower to make on the first visit
    formats: ["image/webp"],
    // uploads get a new, unique file name each time, so a resized copy can be kept for 31 days
    minimumCacheTTL: 2678400,
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  async redirects() {
    return [
      ...legacyRedirects.map(([source, destination]) => ({
        source,
        destination,
        statusCode: 301 as const,
      })),
      // Prompt 03 form /entrance?exam=ecet -> the indexable /entrance/ecet
      {
        source: "/entrance",
        has: [{ type: "query" as const, key: "exam", value: "(?<exam>eapcet|ecet|polycet)" }],
        destination: "/entrance/:exam",
        statusCode: 301 as const,
      },
      // Prompt 04 form /skills?course=autocad-bim -> /skills/autocad-bim (sheet open)
      {
        source: "/skills",
        has: [{ type: "query" as const, key: "course", value: "(?<course>[a-z0-9-]+)" }],
        destination: "/skills/:course",
        statusCode: 301 as const,
      },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/(admin|learn)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
