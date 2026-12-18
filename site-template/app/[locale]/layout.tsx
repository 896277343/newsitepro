import React from "react";
import Script from "next/script";
import { notFound } from "next/navigation";
import "../globals.css";
import { getLocaleMessages, getSiteSettings } from "@/lib/cms/storage";
import { getLocaleMeta, isSupportedLocale } from "@/lib/i18n/locales";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";

export const revalidate = 60;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const settings = getSiteSettings();
  if (!settings.publishedLocales.includes(locale) && locale !== settings.defaultLocale) {
    notFound();
  }

  const t = getLocaleMessages(locale);
  const meta = getLocaleMeta(locale);
  const { ga4Id, googleAdsId, tawkToId } = settings.analytics;
  const primaryGtagId = ga4Id || googleAdsId;

  return (
    <html lang={locale} dir={meta.dir}>
      <body className="min-h-screen bg-[#07111b] font-sans text-slate-100 antialiased">
        <SiteNav
          brandName={settings.brandName}
          logoText={settings.logoText}
          locale={locale}
          publishedLocales={settings.publishedLocales}
          customLocales={settings.customLocales}
          labels={{
            home: t["nav.home"],
            products: t["nav.products"],
            blog: t["nav.blog"],
            about: t["nav.about"],
            contact: t["nav.contact"],
            cta: t["nav.cta"],
            language: t["nav.language"],
          }}
        />
        <main id="main-content">{children}</main>
        <SiteFooter settings={settings} locale={locale} t={t} />

        {primaryGtagId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${primaryGtagId}`}
              strategy="afterInteractive"
            />
            <Script id="site-gtag" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              ${ga4Id ? `gtag('config', '${ga4Id}');` : ""}
              ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ""}
            `}</Script>
          </>
        )}

        {tawkToId && (
          <Script id="site-tawk-to" strategy="afterInteractive">{`
            var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
            (function () {
              var s1 = document.createElement('script');
              var s0 = document.getElementsByTagName('script')[0];
              s1.async = true;
              s1.src = 'https://embed.tawk.to/${tawkToId}';
              s1.charset = 'UTF-8';
              s0.parentNode.insertBefore(s1, s0);
            })();
          `}</Script>
        )}
      </body>
    </html>
  );
}
