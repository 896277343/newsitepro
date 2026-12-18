import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Calendar, Sparkles } from "lucide-react";
import { getLocaleMessages, getSiteSettings, listArticles, resolveArticleLocale } from "@/lib/cms/storage";
import { isSupportedLocale, localizePath } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);
  return buildLocalizedMetadata({
    locale,
    path: "/",
    title: `${settings.tagline} | ${settings.brandName}`,
    description: t["home.lead"] || settings.description,
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);
  const latestArticles = listArticles({ status: "published" }).slice(0, 3);

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.legalName,
    alternateName: settings.brandName,
    url: settings.domain,
    email: settings.contact.email,
    telephone: settings.contact.phone,
    description: settings.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.contact.address,
    },
    ...(settings.socialLinks.length > 0 ? { sameAs: settings.socialLinks } : {}),
  };

  return (
    <div>
      <JsonLd data={orgSchema} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#07111b] py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(249,115,22,0.18),transparent_40%)]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/35 bg-orange-400/10 px-4 py-1.5 text-xs font-semibold tracking-[0.16em] text-orange-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t["home.badge"]}</span>
            </div>
            <h1 className="mt-7 text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-6xl">
              {t["home.h1"]}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">{t["home.lead"]}</p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={localizePath("/contact", locale)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-orange-400"
              >
                <span>{t["home.ctaPrimary"]}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={localizePath("/blog", locale)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <BookOpen className="h-4 w-4" />
                <span>{t["home.ctaSecondary"]}</span>
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-4">
              {[
                [t["home.stat1Value"], t["home.stat1Label"]],
                [t["home.stat2Value"], t["home.stat2Label"]],
                [t["home.stat3Value"], t["home.stat3Label"]],
                [t["home.stat4Value"], t["home.stat4Label"]],
              ].map(([value, label]) => (
                <div key={label} className="bg-[#0b1825] px-5 py-4">
                  <div className="text-xl font-semibold text-orange-300">{value}</div>
                  <div className="mt-1 text-xs uppercase tracking-wider text-slate-400">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Latest Articles (API-driven from Windows Desktop Publisher / FastGPT) */}
      <section className="bg-[#f3f1ea] py-20 text-slate-950">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">{t["home.blogKicker"]}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{t["home.blogTitle"]}</h2>
            </div>
            <Link
              href={localizePath("/blog", locale)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-600"
            >
              <span>{t["home.blogViewAll"]}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {latestArticles.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {t["home.blogEmpty"]}
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {latestArticles.map((article) => {
                const content = resolveArticleLocale(article, locale);
                return (
                  <article
                    key={article.slug}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {article.coverImage && (
                      <img
                        src={article.coverImage}
                        alt={content.title}
                        className="h-48 w-full object-cover"
                        loading="lazy"
                      />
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
                      <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-950">
                        <Link href={localizePath(`/blog/${article.slug}`, locale)} className="hover:text-orange-600">
                          {content.title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{content.excerpt}</p>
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
