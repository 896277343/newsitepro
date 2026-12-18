import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { getArticleBySlug, getLocaleMessages, getSiteSettings, resolveArticleLocale } from "@/lib/cms/storage";
import { isSupportedLocale, localizePath } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const article = getArticleBySlug(slug);
  if (!article || article.status !== "published") notFound();

  const content = resolveArticleLocale(article, locale);
  return buildLocalizedMetadata({
    locale,
    path: `/blog/${article.slug}`,
    title: content.seoTitle || content.title,
    description: content.seoDescription || content.excerpt,
    ogType: "article",
    ogImage: article.coverImage || undefined,
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
  });
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const article = getArticleBySlug(slug);
  if (!article || article.status !== "published") notFound();

  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);
  const content = resolveArticleLocale(article, locale);
  const wordCount = content.contentHtml.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const canonicalUrl = new URL(localizePath(`/blog/${article.slug}`, locale), settings.domain).toString();

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: content.title,
    description: content.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: { "@type": "Organization", name: article.author || settings.brandName },
    publisher: { "@type": "Organization", name: settings.legalName, url: settings.domain },
    mainEntityOfPage: canonicalUrl,
    ...(article.coverImage
      ? { image: article.coverImage.startsWith("http") ? article.coverImage : `${settings.domain}${article.coverImage}` }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t["nav.home"], item: new URL(localizePath("/", locale), settings.domain).toString() },
      { "@type": "ListItem", position: 2, name: t["nav.blog"], item: new URL(localizePath("/blog", locale), settings.domain).toString() },
      { "@type": "ListItem", position: 3, name: content.title, item: canonicalUrl },
    ],
  };

  return (
    <div className="bg-[#f3f1ea] text-slate-950">
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <div className="border-b border-white/10 bg-[#07111b] py-16 text-white">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <Link
            href={localizePath("/blog", locale)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-300 hover:text-orange-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t["blog.backToBlog"]}</span>
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="rounded-full bg-orange-500/20 px-3 py-1 font-semibold text-orange-300">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {t["blog.publishedOn"]}: {new Date(article.publishedAt).toISOString().slice(0, 10)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {readMinutes} {t["blog.minRead"]}
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">{content.title}</h1>
          {content.excerpt && <p className="mt-5 text-lg leading-8 text-slate-300">{content.excerpt}</p>}
        </div>
      </div>

      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        {article.coverImage && (
          <img
            src={article.coverImage}
            alt={content.title}
            className="mb-10 max-h-[460px] w-full rounded-2xl border border-slate-200 object-cover shadow-sm"
          />
        )}

        <div
          className="prose prose-slate prose-lg max-w-none rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-12 prose-headings:font-semibold prose-a:text-orange-700"
          dangerouslySetInnerHTML={{ __html: content.contentHtml }}
        />

        {article.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
