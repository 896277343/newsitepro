import { NextRequest, NextResponse } from "next/server";
import { verifyCmsAuth } from "@/lib/cms/auth";
import { getSiteSettings, listArticles } from "@/lib/cms/storage";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";

export async function GET(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const settings = getSiteSettings();
  const articles = listArticles();
  return NextResponse.json({
    ok: true,
    brandName: settings.brandName,
    domain: settings.domain,
    publishedLocales: settings.publishedLocales,
    supportedLocales: SUPPORTED_LOCALES,
    articleCount: articles.length,
    publishedArticleCount: articles.filter((a) => a.status === "published").length,
    serverTime: new Date().toISOString(),
  });
}
