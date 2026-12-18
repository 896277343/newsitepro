import Link from "next/link";
import type { SiteSettings } from "@/config/site";
import { localizePath } from "@/lib/i18n/locales";

export function SiteFooter({
  settings,
  locale,
  t,
}: {
  settings: SiteSettings;
  locale: string;
  t: Record<string, string>;
}) {
  return (
    <footer className="border-t border-white/10 bg-[#050b11] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 font-bold tracking-wider text-white">
            <span className="inline-block h-5 w-1.5 rounded-full bg-orange-500" />
            <span>{settings.brandName}</span>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">{settings.description}</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{t["footer.website"]}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href={localizePath("/", locale)} className="hover:text-orange-400">{t["nav.home"]}</Link></li>
            <li><Link href={localizePath("/products", locale)} className="hover:text-orange-400">{t["nav.products"]}</Link></li>
            <li><Link href={localizePath("/blog", locale)} className="hover:text-orange-400">{t["nav.blog"]}</Link></li>
            <li><Link href={localizePath("/about", locale)} className="hover:text-orange-400">{t["nav.about"]}</Link></li>
            <li><Link href={localizePath("/contact", locale)} className="hover:text-orange-400">{t["nav.contact"]}</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{t["footer.contact"]}</h2>
          <ul className="mt-4 space-y-2 text-sm text-slate-400">
            <li>{settings.legalName}</li>
            <li><a href={`mailto:${settings.contact.email}`} className="hover:text-orange-400">{settings.contact.email}</a></li>
            <li><a href={`tel:${settings.contact.phone.replace(/\s+/g, "")}`} className="hover:text-orange-400">{settings.contact.phone}</a></li>
            <li>{settings.contact.address}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} {settings.brandName}. {t["footer.rights"]}
      </div>
    </footer>
  );
}
