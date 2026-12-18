import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/cms/storage";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const settings = getSiteSettings();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/"],
      },
    ],
    sitemap: `${settings.domain}/sitemap.xml`,
  };
}
