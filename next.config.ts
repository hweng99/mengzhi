import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

// CSP for a privacy-positioned app: everything same-origin (the /api/interpret route
// proxies NIM server-side, so the browser never talks to NVIDIA directly).
// 'unsafe-inline' is allowed for script/style because Next injects inline
// bootstrap/styles and we don't use nonce middleware; this is acceptable since
// no user-controlled HTML is ever injected (React auto-escapes; no
// dangerouslySetInnerHTML anywhere). img-src allows data:/blob: for the
// html-to-image consultation card.
const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // Pin the workspace root — a stray parent lockfile otherwise makes Next/Turbopack
  // infer the wrong root, which can break tracing/output on Vercel.
  turbopack: { root: projectRoot },
  // Serve the dream-sky / moon art as AVIF→WebP (auto-negotiated per browser); the
  // raw PNG sources in /public are never shipped to clients. Satisfies the handoff's
  // "convert to WebP on deploy" step at the framework level, with responsive resizing.
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
