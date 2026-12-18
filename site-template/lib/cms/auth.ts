import "server-only";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSiteSettings } from "./storage";
import { localizePath } from "@/lib/i18n/locales";

export function verifyCmsAuth(request: NextRequest): NextResponse | null {
  const configured = process.env.CMS_API_KEY || "";
  if (configured.length < 16) {
    return NextResponse.json(
      { error: "CMS_API_KEY is not configured on the server (min 16 chars)." },
      { status: 503 }
    );
  }
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : request.headers.get("x-cms-key")?.trim() || "";

  const expectedBuf = Buffer.from(configured);
  const providedBuf = Buffer.from(token);
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return NextResponse.json({ error: "Unauthorized: invalid CMS API key." }, { status: 401 });
  }
  return null;
}

export function revalidateCmsContent(slug?: string) {
  const settings = getSiteSettings();
  revalidatePath("/sitemap.xml");
  revalidatePath("/robots.txt");
  for (const locale of settings.publishedLocales) {
    revalidatePath(localizePath("/", locale));
    revalidatePath(localizePath("/blog", locale));
    if (slug) {
      revalidatePath(localizePath(`/blog/${slug}`, locale));
    }
  }
}

export function revalidateAllSitePages() {
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/robots.txt");
}
