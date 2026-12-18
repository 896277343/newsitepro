import type { MetadataRoute } from "next";
import { getSiteSettings, listArticles } from "@/lib/cms/storage";
import { DEFAULT_LOCALE, localizePath } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const settings = getSiteSettings();
  const locales = settings.publishedLocales;
  const domain = settings.domain;

  const urlFor = (path: string, locale: string) => new URL(localizePath(path, locale), domain).toString();
  const alternatesFor = (path: string) => ({
    languages: {
      ...Object.fromEntries(locales.map((lang) => [lang, urlFor(path, lang)])),
      "x-default": urlFor(path, DEFAULT_LOCALE),
    },
  });

  const staticPages = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/products", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/blog", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.7, changeFrequency: "monthly" as const },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const page of staticPages) {
    for (const locale of locales) {
      entries.push({
        url: urlFor(page.path, locale),
        alternates: alternatesFor(page.path),
        lastModified: new Date(),
        changeFrequency: page.changeFrequency,
        priority: page.priority,
      });
    }
  }

  const publishedArticles = listArticles({ status: "published" });
  for (const article of publishedArticles) {
    const articlePath = `/blog/${article.slug}`;
    for (const locale of locales) {
      entries.push({
        url: urlFor(articlePath, locale),
        alternates: alternatesFor(articlePath),
        lastModified: new Date(article.updatedAt || article.publishedAt),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
