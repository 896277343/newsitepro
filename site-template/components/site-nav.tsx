"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Globe, Menu } from "lucide-react";
import { getLocaleMeta, localizePath } from "@/lib/i18n/locales";

type NavProps = {
  brandName: string;
  logoText: string;
  locale: string;
  publishedLocales: string[];
  customLocales?: Array<{ code: string; name: string; region: string; dir?: "ltr" | "rtl" }>;
  labels: {
    home: string;
    products: string;
    blog: string;
    about: string;
    contact: string;
    cta: string;
    language: string;
  };
};

export function SiteNav({ brandName, logoText, locale, publishedLocales, customLocales, labels }: NavProps) {
  const pathname = usePathname();
  const langRef = useRef<HTMLDetailsElement>(null);
  const mobileRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (langRef.current) langRef.current.open = false;
    if (mobileRef.current) mobileRef.current.open = false;
  }, [pathname]);

  const navLinks = [
    { href: localizePath("/", locale), label: labels.home },
    { href: localizePath("/products", locale), label: labels.products },
    { href: localizePath("/blog", locale), label: labels.blog },
    { href: localizePath("/about", locale), label: labels.about },
    { href: localizePath("/contact", locale), label: labels.contact },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07111b]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Link href={localizePath("/", locale)} className="flex items-center gap-2.5 font-bold tracking-wider">
          <span className="inline-block h-6 w-1.5 rounded-full bg-orange-500" />
          <span className="text-base sm:text-lg">{logoText || brandName}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-200 md:flex">
          {navLinks.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-orange-400">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={localizePath("/contact", locale)}
            className="hidden rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-400 sm:inline-flex"
          >
            {labels.cta}
          </Link>

          {publishedLocales.length > 1 && (
            <details ref={langRef} className="relative">
              <summary
                aria-label={labels.language}
                className="flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-md border border-white/20 px-2.5 text-xs font-semibold uppercase tracking-wide hover:bg-white/10"
              >
                <Globe className="h-4 w-4 text-orange-400" />
                <span>{locale}</span>
              </summary>
              <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-72 min-w-40 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1.5 text-slate-900 shadow-xl">
                {publishedLocales.map((code) => {
                  const meta = getLocaleMeta(code, customLocales);
                  return (
                    <Link
                      key={code}
                      href={localizePath(pathname, code)}
                      hrefLang={code}
                      lang={code}
                      onClick={() => {
                        if (langRef.current) langRef.current.open = false;
                      }}
                      className={`block rounded-md px-3 py-2 text-sm hover:bg-slate-100 ${
                        code === locale ? "font-semibold text-orange-600" : ""
                      }`}
                    >
                      {meta.name}
                    </Link>
                  );
                })}
              </div>
            </details>
          )}

          <details ref={mobileRef} className="relative md:hidden">
            <summary
              aria-label="Menu"
              className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md border border-white/20 hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </summary>
            <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 rounded-lg border border-slate-200 bg-white p-3 text-slate-900 shadow-xl">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (mobileRef.current) mobileRef.current.open = false;
                  }}
                  className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-slate-100"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
