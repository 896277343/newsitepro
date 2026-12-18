import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocaleMessages, getSiteSettings } from "@/lib/cms/storage";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);
  return buildLocalizedMetadata({
    locale,
    path: "/about",
    title: `${t["nav.about"]} ${settings.brandName}`,
    description: t["about.lead"],
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);

  return (
    <div>
      <section className="border-b border-white/10 bg-[#07111b] py-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">{t["about.kicker"]}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{t["about.title"]}</h1>
          <p className="mt-5 text-lg leading-8 text-slate-300">{t["about.lead"]}</p>
        </div>
      </section>

      <section className="bg-[#f3f1ea] py-16 text-slate-900">
        <div className="mx-auto max-w-5xl space-y-6 px-5 sm:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-semibold">{settings.legalName}</h2>
            <p className="mt-4 leading-7 text-slate-600">{settings.description}</p>
            <p className="mt-4 text-sm text-slate-500">{settings.contact.address}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
