import Link from "next/link";
import { getSiteSettings } from "@/lib/cms/storage";

export default function NotFound() {
  const settings = getSiteSettings();
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`Page Not Found | ${settings.brandName}`}</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#07111b",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: "480px" }}>
          <p style={{ color: "#f97316", fontWeight: 700, letterSpacing: "0.2em", fontSize: "13px" }}>404</p>
          <h1 style={{ fontSize: "36px", margin: "12px 0 16px" }}>Page not found</h1>
          <p style={{ color: "#94a3b8", lineHeight: 1.6, marginBottom: "28px" }}>
            The page you requested is unavailable or has moved.
          </p>
          <Link
            href="/"
            style={{
              display: "inline-block",
              background: "#f97316",
              color: "#07111b",
              fontWeight: 600,
              textDecoration: "none",
              padding: "12px 28px",
              borderRadius: "8px",
            }}
          >
            Return Home
          </Link>
        </div>
      </body>
    </html>
  );
}
