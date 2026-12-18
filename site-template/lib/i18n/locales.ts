export const SUPPORTED_LOCALES = [
  { code: "en", name: "English", region: "Global", ogLocale: "en_US", dir: "ltr" as const },
  { code: "de", name: "Deutsch", region: "Germany", ogLocale: "de_DE", dir: "ltr" as const },
  { code: "es", name: "Español", region: "Spain / LATAM", ogLocale: "es_ES", dir: "ltr" as const },
  { code: "ru", name: "Русский", region: "Russia / CIS", ogLocale: "ru_RU", dir: "ltr" as const },
  { code: "ko", name: "한국어", region: "South Korea", ogLocale: "ko_KR", dir: "ltr" as const },
  { code: "ar", name: "العربية", region: "Middle East", ogLocale: "ar_SA", dir: "rtl" as const },
  { code: "fr", name: "Français", region: "France", ogLocale: "fr_FR", dir: "ltr" as const },
  { code: "ja", name: "日本語", region: "Japan", ogLocale: "ja_JP", dir: "ltr" as const },
  { code: "pt", name: "Português", region: "Brazil / Portugal", ogLocale: "pt_BR", dir: "ltr" as const },
  { code: "it", name: "Italiano", region: "Italy", ogLocale: "it_IT", dir: "ltr" as const },
  { code: "tr", name: "Türkçe", region: "Turkey", ogLocale: "tr_TR", dir: "ltr" as const },
  { code: "vi", name: "Tiếng Việt", region: "Vietnam", ogLocale: "vi_VN", dir: "ltr" as const },
  { code: "th", name: "ไทย", region: "Thailand", ogLocale: "th_TH", dir: "ltr" as const },
  { code: "id", name: "Bahasa Indonesia", region: "Indonesia", ogLocale: "id_ID", dir: "ltr" as const },
  { code: "pl", name: "Polski", region: "Poland", ogLocale: "pl_PL", dir: "ltr" as const },
  { code: "nl", name: "Nederlands", region: "Netherlands", ogLocale: "nl_NL", dir: "ltr" as const },
] as const;

export type LocaleCode = string;

export const DEFAULT_LOCALE = "en";

const RTL_PREFIXES = new Set(["ar", "fa", "he", "ur"]);
const RESERVED_ROOT_SEGMENTS = new Set([
  "api", "admin", "blog", "products", "projects", "about", "contact",
  "solutions", "why-us", "privacy-policy", "inquiry", "posts", "pages",
  "sf6-calculator", "sitemap.xml", "robots.txt", "favicon.ico",
]);

export const LOCALE_MAP = new Map<string, { code: string; name: string; region: string; ogLocale: string; dir: "ltr" | "rtl" }>(
  SUPPORTED_LOCALES.map((item) => [item.code, item])
);

export function isSupportedLocale(value: string | undefined): value is string {
  if (!value) return false;
  const lower = value.toLowerCase();
  if (LOCALE_MAP.has(lower)) return true;
  if (RESERVED_ROOT_SEGMENTS.has(lower)) return false;
  return /^[a-z]{2}(-[a-z]{2})?$/.test(lower);
}

export function getLocaleMeta(
  code: string,
  customLocales?: Array<{ code: string; name: string; region: string; dir?: "ltr" | "rtl" }>
) {
  const lower = (code || DEFAULT_LOCALE).toLowerCase();
  const custom = customLocales?.find((c) => c.code.toLowerCase() === lower);
  if (custom) {
    return {
      code: lower,
      name: custom.name || lower.toUpperCase(),
      region: custom.region || "Custom",
      ogLocale: `${lower.split("-")[0]}_${(lower.split("-")[1] || lower.split("-")[0]).toUpperCase()}`,
      dir: custom.dir || (RTL_PREFIXES.has(lower.split("-")[0]) ? ("rtl" as const) : ("ltr" as const)),
    };
  }
  const builtIn = LOCALE_MAP.get(lower);
  if (builtIn) return builtIn;
  const base = lower.split("-")[0];
  return {
    code: lower,
    name: lower.toUpperCase(),
    region: "Custom",
    ogLocale: `${base}_${(lower.split("-")[1] || base).toUpperCase()}`,
    dir: RTL_PREFIXES.has(base) ? ("rtl" as const) : ("ltr" as const),
  };
}

export function localizePath(pathname: string, locale: string): string {
  const [pathWithQuery, hash = ""] = pathname.split("#", 2);
  const [path = "/", query = ""] = pathWithQuery.split("?", 2);
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const parts = normalized.split("/");
  if (parts[1] && isSupportedLocale(parts[1])) {
    parts.splice(1, 1);
  }
  const cleanPath = parts.join("/") || "/";
  const localized =
    locale === DEFAULT_LOCALE
      ? cleanPath
      : `/${locale}${cleanPath === "/" ? "" : cleanPath}`;
  return `${localized}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}
