import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocaleMessages } from "@/lib/cms/storage";
import { isSupportedLocale, localizePath } from "@/lib/i18n/locales";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const t = getLocaleMessages(locale);
  return buildLocalizedMetadata({
    locale,
    path: "/products",
    title: t["products.title"],
    description: t["products.lead"],
  });
}

const sampleBands = [
  { band: "MF", range: "0.1–10 kHz", power: "Up to 2000 kW", use: "Forging, billet through-heating, melting" },
  { band: "UF", range: "10–50 kHz", power: "30–300 kW", use: "Shaft hardening, bar & pipe heat treatment" },
  { band: "HF", range: "50–200 kHz", power: "30–200 kW", use: "Surface hardening, brazing, localized heating" },
  { band: "UHF", range: "200–1000 kHz", power: "30–60 kW", use: "Precision parts, fine wire, micro-brazing" },
];

export default async function ProductsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const t = getLocaleMessages(locale);

  return (
    <div>
      <section className="border-b border-white/10 bg-[#07111b] py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">{t["products.kicker"]}</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            {t["products.title"]}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">{t["products.lead"]}</p>
        </div>
      </section>

      <section className="bg-[#f3f1ea] py-16 text-slate-950">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 sm:px-8 md:grid-cols-2">
          {sampleBands.map((item) => (
            <div key={item.band} className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
                {item.band} · {item.range}
              </div>
              <h2 className="mt-4 text-2xl font-semibold">{item.power}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.use}</p>
              <Link
                href={localizePath("/contact", locale)}
                className="mt-6 inline-flex text-sm font-semibold text-orange-700 hover:text-orange-600"
              >
                {t["nav.cta"]} →
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
