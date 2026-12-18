import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocaleMessages, getSiteSettings } from "@/lib/cms/storage";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/contact-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);
  return buildLocalizedMetadata({
    locale,
    path: "/contact",
    title: `${t["nav.contact"]} ${settings.brandName}`,
    description: t["contact.lead"],
  });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const settings = getSiteSettings();
  const t = getLocaleMessages(locale);

  return (
    <div>
      <section className="border-b border-white/10 bg-[#07111b] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">{t["contact.kicker"]}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{t["contact.title"]}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">{t["contact.lead"]}</p>
        </div>
      </section>

      <section className="bg-[#f3f1ea] py-16 text-slate-900">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-[1.2fr_0.8fr]">
          <ContactForm
            labels={{
              name: t["contact.name"],
              email: t["contact.email"],
              company: t["contact.company"],
              message: t["contact.message"],
              submit: t["contact.submit"],
              sent: t["contact.sent"],
            }}
          />
          <aside className="h-fit rounded-2xl bg-[#07111b] p-8 text-white">
            <h2 className="text-xl font-semibold">{settings.brandName}</h2>
            <div className="mt-6 space-y-3 text-sm text-slate-300">
              <p>{settings.legalName}</p>
              <p>{settings.contact.email}</p>
              <p>{settings.contact.phone}</p>
              <p>{settings.contact.address}</p>
              <p>{settings.contact.hours}</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
