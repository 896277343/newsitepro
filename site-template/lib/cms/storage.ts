import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { defaultSiteSettings, type SiteSettings } from "@/config/site";
import defaultEnMessages from "@/messages/en.json";
import { DEFAULT_LOCALE, isSupportedLocale } from "@/lib/i18n/locales";

export type ArticleLocaleContent = {
  title: string;
  excerpt: string;
  contentHtml: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type ArticleRecord = {
  slug: string;
  status: "draft" | "published";
  category: string;
  tags: string[];
  coverImage: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  locales: Record<string, ArticleLocaleContent>;
};

export function getDataDir(): string {
  const configured = process.env.CMS_DATA_DIR || "./data";
  return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
}

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function ensureCmsDirectories() {
  const base = getDataDir();
  ensureDir(base);
  ensureDir(path.join(base, "articles"));
  ensureDir(path.join(base, "translations"));
  ensureDir(path.join(base, "uploads"));
  return base;
}

export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return cleaned || `post-${Date.now()}`;
}

// --- Settings ---

export function getSiteSettings(): SiteSettings {
  const base = getDataDir();
  const filePath = path.join(base, "settings.json");
  if (!fs.existsSync(filePath)) {
    return defaultSiteSettings;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<SiteSettings>;
    return {
      ...defaultSiteSettings,
      ...raw,
      domain: (raw.domain || defaultSiteSettings.domain).replace(/\/$/, ""),
      contact: { ...defaultSiteSettings.contact, ...(raw.contact || {}) },
      seo: { ...defaultSiteSettings.seo, ...(raw.seo || {}) },
      analytics: { ...defaultSiteSettings.analytics, ...(raw.analytics || {}) },
      publishedLocales:
        Array.isArray(raw.publishedLocales) && raw.publishedLocales.length > 0
          ? Array.from(new Set([DEFAULT_LOCALE, ...raw.publishedLocales.filter(isSupportedLocale)]))
          : defaultSiteSettings.publishedLocales,
    };
  } catch {
    return defaultSiteSettings;
  }
}

export function saveSiteSettings(partial: Partial<SiteSettings>): SiteSettings {
  const base = ensureCmsDirectories();
  const current = getSiteSettings();
  const next: SiteSettings = {
    ...current,
    ...partial,
    domain: (partial.domain ?? current.domain).replace(/\/$/, ""),
    contact: { ...current.contact, ...(partial.contact || {}) },
    seo: { ...current.seo, ...(partial.seo || {}) },
    analytics: { ...current.analytics, ...(partial.analytics || {}) },
    publishedLocales:
      Array.isArray(partial.publishedLocales) && partial.publishedLocales.length > 0
        ? Array.from(new Set([DEFAULT_LOCALE, ...partial.publishedLocales.filter(isSupportedLocale)]))
        : current.publishedLocales,
  };
  fs.writeFileSync(path.join(base, "settings.json"), `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return next;
}

// --- Translations ---

export function getSourceMessages(): Record<string, string> {
  return { ...defaultEnMessages };
}

export function getLocaleMessages(locale: string): Record<string, string> {
  const defaults = getSourceMessages();
  if (!isSupportedLocale(locale)) return defaults;
  const base = getDataDir();
  const filePath = path.join(base, "translations", `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    return defaults;
  }
  try {
    const overrides = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, string>;
    return { ...defaults, ...overrides };
  } catch {
    return defaults;
  }
}

export function saveLocaleMessages(locale: string, messages: Record<string, string>): Record<string, string> {
  if (!isSupportedLocale(locale)) {
    throw new Error(`Unsupported locale: ${locale}`);
  }
  const base = ensureCmsDirectories();
  const filePath = path.join(base, "translations", `${locale}.json`);
  let existing: Record<string, string> = {};
  if (fs.existsSync(filePath)) {
    try {
      existing = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, string>;
    } catch {
      existing = {};
    }
  }
  const merged = { ...existing, ...messages };
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
  return merged;
}

// --- Articles ---

function articleFilePath(slug: string): string {
  const safe = sanitizeSlug(slug);
  return path.join(getDataDir(), "articles", `${safe}.json`);
}

export function listArticles(options?: { status?: "draft" | "published"; category?: string; search?: string }): ArticleRecord[] {
  const dir = path.join(getDataDir(), "articles");
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  const items: ArticleRecord[] = [];
  for (const file of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as ArticleRecord;
      if (options?.status && parsed.status !== options.status) continue;
      if (options?.category && parsed.category.toLowerCase() !== options.category.toLowerCase()) continue;
      if (options?.search) {
        const q = options.search.toLowerCase();
        const hay = `${parsed.slug} ${parsed.category} ${parsed.tags.join(" ")} ${Object.values(parsed.locales)
          .map((l) => `${l.title} ${l.excerpt}`)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      items.push(parsed);
    } catch {
      // Skip malformed JSON
    }
  }
  return items.sort((a, b) => new Date(b.publishedAt || b.updatedAt).getTime() - new Date(a.publishedAt || a.updatedAt).getTime());
}

export function getArticleBySlug(slug: string): ArticleRecord | null {
  const fp = articleFilePath(slug);
  if (!fs.existsSync(fp)) return null;
  try {
    return JSON.parse(fs.readFileSync(fp, "utf8")) as ArticleRecord;
  } catch {
    return null;
  }
}

export function resolveArticleLocale(article: ArticleRecord, locale: string): ArticleLocaleContent & { resolvedLocale: string } {
  if (article.locales[locale]?.title) {
    return { ...article.locales[locale], resolvedLocale: locale };
  }
  if (article.locales[DEFAULT_LOCALE]?.title) {
    return { ...article.locales[DEFAULT_LOCALE], resolvedLocale: DEFAULT_LOCALE };
  }
  const firstKey = Object.keys(article.locales)[0] || DEFAULT_LOCALE;
  return {
    ...(article.locales[firstKey] || { title: article.slug, excerpt: "", contentHtml: "" }),
    resolvedLocale: firstKey,
  };
}

export function upsertArticle(record: ArticleRecord): ArticleRecord {
  ensureCmsDirectories();
  const safeSlug = sanitizeSlug(record.slug);
  const existing = getArticleBySlug(safeSlug);
  const now = new Date().toISOString();
  const next: ArticleRecord = {
    slug: safeSlug,
    status: record.status || existing?.status || "published",
    category: record.category || existing?.category || "Engineering",
    tags: Array.isArray(record.tags) ? record.tags : existing?.tags || [],
    coverImage: record.coverImage ?? existing?.coverImage ?? "",
    author: record.author || existing?.author || getSiteSettings().brandName,
    publishedAt: record.publishedAt || existing?.publishedAt || now,
    updatedAt: now,
    locales: {
      ...(existing?.locales || {}),
      ...record.locales,
    },
  };
  fs.writeFileSync(articleFilePath(safeSlug), `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return next;
}

export function deleteArticle(slug: string): boolean {
  const fp = articleFilePath(slug);
  if (!fs.existsSync(fp)) return false;
  fs.unlinkSync(fp);
  return true;
}

// --- Media Uploads ---

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

export function saveUploadedMedia(
  buffer: Buffer,
  mimeType: string,
  originalName?: string,
  seoName?: string
): { filename: string; url: string } {
  const base = ensureCmsDirectories();
  const ext = ALLOWED_MIME_EXT[mimeType] || path.extname(originalName || "").toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"].includes(ext)) {
    throw new Error("Unsupported image format. Allowed: jpg, png, webp, gif, svg.");
  }
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error("Image exceeds 8MB limit.");
  }
  const rawName = (seoName || originalName || "image").replace(/\.[^.]+$/, "");
  const stem =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9\s-]+/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "image";
  const hash = crypto.randomBytes(2).toString("hex");
  const filename = `${stem}-${hash}${ext}`;
  fs.writeFileSync(path.join(base, "uploads", filename), buffer);
  return { filename, url: `/images/uploads/${filename}` };
}

export function readUploadedMedia(filename: string): { buffer: Buffer; contentType: string } | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) return null;
  const fp = path.join(getDataDir(), "uploads", filename);
  if (!fs.existsSync(fp)) return null;
  const ext = path.extname(filename).toLowerCase();
  const contentTypeMap: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
  };
  return {
    buffer: fs.readFileSync(fp),
    contentType: contentTypeMap[ext] || "application/octet-stream",
  };
}
