import { NextRequest, NextResponse } from "next/server";
import { verifyCmsAuth, revalidateAllSitePages } from "@/lib/cms/auth";
import { getSiteSettings, saveSiteSettings } from "@/lib/cms/storage";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import type { SiteSettings } from "@/config/site";

export async function GET(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  return NextResponse.json({
    settings: getSiteSettings(),
    supportedLocales: SUPPORTED_LOCALES,
  });
}

export async function PUT(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  let body: Partial<SiteSettings>;
  try {
    body = (await request.json()) as Partial<SiteSettings>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updated = saveSiteSettings(body);
  revalidateAllSitePages();
  return NextResponse.json({ ok: true, settings: updated });
}
