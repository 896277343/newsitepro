import "server-only";
import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/cms/storage";
import { DEFAULT_LOCALE, getLocaleMeta, localizePath } from "@/lib/i18n/locales";

type PageSeoInput = {
  locale: string;
  path: string;
  title: string;
  description: string;
  ogType?: "website" | "article";
  ogImage?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
};

export function buildLocalizedMetadata(input: PageSeoInput): Metadata {
  const settings = getSiteSettings();
  const baseDomain = settings.domain;
  const suffix = settings.seo.titleSuffix || settings.brandName;
  const finalTitle =
    suffix && !input.title.includes(suffix) && input.title.length + suffix.length + 3 <= 65
      ? `${input.title} | ${suffix}`
      : input.title;

  const urlFor = (lang: string) => new URL(localizePath(input.path, lang), baseDomain).toString();
  const canonical = urlFor(input.locale);
  const ogImg = input.ogImage || settings.seo.defaultOgImage || "/og-default.svg";
  const localeMeta = getLocaleMeta(input.locale);
  const alternateOgLocales = settings.publishedLocales
    .filter((l) => l !== input.locale)
    .map((l) => getLocaleMeta(l).ogLocale);

  return {
    metadataBase: new URL(baseDomain),
    title: finalTitle,
    description: input.description,
    robots: input.noIndex ? { index: false, follow: true } : { index: true, follow: true },
    alternates: {
      canonical,
      languages: {
        ...Object.fromEntries(settings.publishedLocales.map((lang) => [lang, urlFor(lang)])),
        "x-default": urlFor(DEFAULT_LOCALE),
      },
    },
    openGraph: {
      type: input.ogType || "website",
      title: finalTitle,
      description: input.description,
      url: canonical,
      siteName: settings.brandName,
      locale: localeMeta.ogLocale,
      alternateLocale: alternateOgLocales,
      images: [{ url: ogImg, width: 1200, height: 630, alt: finalTitle }],
      ...(input.ogType === "article" && input.publishedTime
        ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime || input.publishedTime }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: finalTitle,
      description: input.description,
      images: [ogImg],
    },
  };
}
