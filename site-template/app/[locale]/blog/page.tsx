import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar } from "lucide-react";
import { getLocaleMessages, listArticles, resolveArticleLocale } from "@/lib/cms/storage";
import { isSupportedLocale, localizePath } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const t = getLocaleMessages(locale);
  return buildLocalizedMetadata({
    locale,
    path: "/blog",
    title: t["blog.title"],
    description: t["blog.lead"],
  });
}

export default async function BlogIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const t = getLocaleMessages(locale);
  const articles = listArticles({ status: "published" });

  return (
    <div>
      <section className="border-b border-white/10 bg-[#07111b] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">{t["blog.kicker"]}</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            {t["blog.title"]}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">{t["blog.lead"]}</p>
        </div>
      </section>

      <section className="bg-[#f3f1ea] py-16 text-slate-950">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {articles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              {t["blog.noArticles"]}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => {
                const content = resolveArticleLocale(article, locale);
                return (
                  <article
                    key={article.slug}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    {article.coverImage && (
                      <img src={article.coverImage} alt={content.title} className="h-48 w-full object-cover" />
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 font-semibold text-orange-700">
                          {article.category}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(article.publishedAt).toISOString().slice(0, 10)}
                        </span>
                      </div>
                      <h2 className="mt-3 text-xl font-semibold leading-snug">
                        <Link href={localizePath(`/blog/${article.slug}`, locale)} className="hover:text-orange-600">
                          {content.title}
                        </Link>
                      </h2>
                      <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{content.excerpt}</p>
                      <Link
                        href={localizePath(`/blog/${article.slug}`, locale)}
                        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-600"
                      >
                        <span>{t["blog.readMore"]}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
