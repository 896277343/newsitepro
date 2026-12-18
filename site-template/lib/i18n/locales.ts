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
] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const DEFAULT_LOCALE: LocaleCode = "en";

export const LOCALE_MAP = new Map<string, (typeof SUPPORTED_LOCALES)[number]>(
  SUPPORTED_LOCALES.map((item) => [item.code, item])
);

export function isSupportedLocale(value: string | undefined): value is LocaleCode {
  return Boolean(value && LOCALE_MAP.has(value));
}

export function getLocaleMeta(code: string) {
  return LOCALE_MAP.get(code) ?? SUPPORTED_LOCALES[0];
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
