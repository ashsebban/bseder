import type { NextConfig } from "next";

// Rules every page sends to the browser.
const securityHeaders = [
  // Other sites can't show Beseder inside theirs to trick someone into tapping something.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  // Always use the encrypted address, for a year.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  // Files are only what the server says they are.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Outside links see which site they came from, not which page (a reset link has a secret in it).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Location is for shuls and mikvahs. Nothing here uses the rest.
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  reactStrictMode: true,
  transpilePackages: ["@hebcal/core"],
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
