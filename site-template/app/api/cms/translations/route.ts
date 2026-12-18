import { NextRequest, NextResponse } from "next/server";
import { verifyCmsAuth, revalidateAllSitePages } from "@/lib/cms/auth";
import { getLocaleMessages, getSourceMessages, saveLocaleMessages } from "@/lib/cms/storage";
import { isSupportedLocale } from "@/lib/i18n/locales";

export async function GET(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") || "en";
  const source = getSourceMessages();
  const messages = getLocaleMessages(locale);

  return NextResponse.json({
    locale,
    source,
    messages,
  });
}

export async function PUT(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  let body: { locale?: string; messages?: Record<string, string> };
  try {
    body = (await request.json()) as { locale?: string; messages?: Record<string, string> };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.locale || !isSupportedLocale(body.locale)) {
    return NextResponse.json({ error: "Invalid or unsupported locale." }, { status: 400 });
  }
  if (!body.messages || typeof body.messages !== "object" || Array.isArray(body.messages)) {
    return NextResponse.json({ error: "Missing messages object." }, { status: 400 });
  }

  const saved = saveLocaleMessages(body.locale, body.messages);
  revalidateAllSitePages();
  return NextResponse.json({ ok: true, locale: body.locale, count: Object.keys(saved).length });
}
