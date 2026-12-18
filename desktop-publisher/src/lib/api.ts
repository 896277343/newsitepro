import type {
  AiWriterConfig,
  ArticleLocaleContent,
  ArticleRecord,
  SiteProfile,
  SiteSettings,
  StudioState,
  TranslationAiConfig,
} from "../types";

declare global {
  interface Window {
    desktopAPI?: {
      loadState: () => Promise<StudioState | null>;
      saveState: (state: StudioState) => Promise<boolean>;
      httpRequest: (options: {
        url: string;
        method?: string;
        headers?: Record<string, string>;
        body?: unknown;
        timeoutMs?: number;
      }) => Promise<{ ok: boolean; status: number; statusText: string; text: string; json: unknown }>;
      openExternal: (url: string) => Promise<void>;
    };
  }
}

const STORAGE_KEY = "site_publisher_studio_state_v1";

export async function loadStudioState(): Promise<StudioState | null> {
  if (window.desktopAPI) {
    return window.desktopAPI.loadState();
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as StudioState) : null;
}

export async function saveStudioState(state: StudioState): Promise<void> {
  if (window.desktopAPI) {
    await window.desktopAPI.saveState(state);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function openUrlExternal(url: string) {
  if (window.desktopAPI) {
    void window.desktopAPI.openExternal(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

async function httpRequest(options: {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
}) {
  if (window.desktopAPI) {
    return window.desktopAPI.httpRequest(options);
  }
  const res = await fetch(options.url, {
    method: options.method || "GET",
    headers: options.headers,
    body:
      options.body !== undefined
        ? typeof options.body === "string"
          ? options.body
          : JSON.stringify(options.body)
        : undefined,
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore
  }
  return { ok: res.ok, status: res.status, statusText: res.statusText, text, json };
}

function siteBase(site: SiteProfile) {
  return site.domain.replace(/\/$/, "");
}

function cmsHeaders(site: SiteProfile) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${site.apiKey}`,
  };
}

// --- Site CMS API calls ---

export async function checkSiteHealth(site: SiteProfile) {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/health`,
    headers: cmsHeaders(site),
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}: ${res.text.slice(0, 120)}`);
  }
  return res.json as {
    ok: boolean;
    brandName: string;
    domain: string;
    publishedLocales: string[];
    articleCount: number;
    publishedArticleCount: number;
  };
}

export async function fetchSiteArticles(site: SiteProfile): Promise<ArticleRecord[]> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/articles`,
    headers: cmsHeaders(site),
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
  return ((res.json as { articles?: ArticleRecord[] })?.articles || []);
}

export async function publishSiteArticle(site: SiteProfile, article: Partial<ArticleRecord>): Promise<ArticleRecord> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/articles`,
    method: "POST",
    headers: cmsHeaders(site),
    body: article,
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}: ${res.text.slice(0, 200)}`);
  }
  return (res.json as { article: ArticleRecord }).article;
}

export async function deleteSiteArticle(site: SiteProfile, slug: string): Promise<void> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/articles/${encodeURIComponent(slug)}`,
    method: "DELETE",
    headers: cmsHeaders(site),
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
}

export async function uploadSiteImage(site: SiteProfile, file: File): Promise<{ url: string; absoluteUrl: string }> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/media`,
    method: "POST",
    headers: cmsHeaders(site),
    body: { dataBase64, mimeType: file.type, filename: file.name },
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `Upload HTTP ${res.status}`);
  }
  return res.json as { url: string; absoluteUrl: string };
}

export async function fetchSiteSettings(site: SiteProfile): Promise<SiteSettings> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/settings`,
    headers: cmsHeaders(site),
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
  return (res.json as { settings: SiteSettings }).settings;
}

export async function updateSiteSettings(site: SiteProfile, settings: Partial<SiteSettings>): Promise<SiteSettings> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/settings`,
    method: "PUT",
    headers: cmsHeaders(site),
    body: settings,
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
  return (res.json as { settings: SiteSettings }).settings;
}

export async function fetchSiteTranslations(
  site: SiteProfile,
  locale: string
): Promise<{ source: Record<string, string>; messages: Record<string, string> }> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/translations?locale=${encodeURIComponent(locale)}`,
    headers: cmsHeaders(site),
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
  return res.json as { source: Record<string, string>; messages: Record<string, string> };
}

export async function pushSiteTranslations(
  site: SiteProfile,
  locale: string,
  messages: Record<string, string>
): Promise<void> {
  const res = await httpRequest({
    url: `${siteBase(site)}/api/cms/translations`,
    method: "PUT",
    headers: cmsHeaders(site),
    body: { locale, messages },
  });
  if (!res.ok) {
    throw new Error((res.json as { error?: string } | null)?.error || `HTTP ${res.status}`);
  }
}

// --- AI Writing & FastGPT ---

function extractJsonBlock(raw: string): Record<string, unknown> {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  }
  throw new Error("AI response did not contain valid JSON");
}

export async function generateArticleWithAi(
  ai: AiWriterConfig,
  topic: string
): Promise<{
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  contentHtml: string;
  tags: string[];
}> {
  if (!ai.apiUrl || !ai.apiKey) {
    throw new Error("请先在「AI & FastGPT 中心」配置 API 地址和 API Key。");
  }

  const userPrompt = `Write a comprehensive, SEO-optimized technical article about: "${topic}".
${ai.knowledgeBaseUrl ? `Reference knowledge base context URL: ${ai.knowledgeBaseUrl}\n` : ""}
Respond ONLY with a valid JSON object containing:
{
  "title": "compelling H1 title (<= 65 chars)",
  "excerpt": "2-sentence summary (<= 160 chars)",
  "seoTitle": "SEO title (<= 60 chars)",
  "seoDescription": "SEO meta description (130-158 chars)",
  "tags": ["tag1", "tag2", "tag3"],
  "contentHtml": "<h2>...</h2><p>...</p>..."
}`;

  const body: Record<string, unknown> = {
    model: ai.model || "gpt-4o-mini",
    temperature: ai.temperature ?? 0.5,
    stream: false,
    messages: [
      { role: "system", content: ai.rolePrompt },
      { role: "user", content: userPrompt },
    ],
  };

  // FastGPT supports `detail: false`
  if (ai.providerType === "fastgpt") {
    body.detail = false;
  }

  const res = await httpRequest({
    url: ai.apiUrl,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ai.apiKey}`,
    },
    body,
    timeoutMs: 120000,
  });

  if (!res.ok) {
    throw new Error(`AI API Error HTTP ${res.status}: ${res.text.slice(0, 200)}`);
  }

  const content = (res.json as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("AI API returned empty message content.");
  }

  try {
    const parsed = extractJsonBlock(content);
    return {
      title: String(parsed.title || topic),
      excerpt: String(parsed.excerpt || ""),
      seoTitle: String(parsed.seoTitle || parsed.title || topic),
      seoDescription: String(parsed.seoDescription || parsed.excerpt || ""),
      contentHtml: String(parsed.contentHtml || `<p>${content}</p>`),
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
    };
  } catch {
    // Fallback if FastGPT returned plain Markdown/HTML instead of JSON
    return {
      title: topic,
      excerpt: content.replace(/<[^>]+>/g, " ").slice(0, 160).trim(),
      seoTitle: topic.slice(0, 60),
      seoDescription: content.replace(/<[^>]+>/g, " ").slice(0, 155).trim(),
      contentHtml: content,
      tags: [],
    };
  }
}

// --- AI Translation ---

export async function translateJsonWithAi(
  cfg: TranslationAiConfig,
  targetLocale: string,
  payload: Record<string, string>
): Promise<Record<string, string>> {
  if (!cfg.apiUrl || !cfg.apiKey) {
    throw new Error("请先在「多语言 & 翻译 AI」中填写翻译 AI 的 API 地址和 Key。");
  }

  const systemPrompt = `You are a professional industrial B2B translator.
Translate all string values in the given JSON object into target language "${targetLocale}".
Rules:
1. Keep all JSON keys IDENTICAL.
2. NEVER translate or alter these protected brand/technical terms: ${cfg.glossary || "none"}.
3. Preserve any HTML tags (<h2>, <p>, <strong>, <a>, etc.) intact.
4. Return ONLY valid JSON.`;

  const res = await httpRequest({
    url: cfg.apiUrl,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: {
      model: cfg.model || "gpt-4o-mini",
      temperature: cfg.temperature ?? 0.2,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(payload) },
      ],
    },
    timeoutMs: 120000,
  });

  if (!res.ok) {
    throw new Error(`Translation AI HTTP ${res.status}: ${res.text.slice(0, 200)}`);
  }

  const content = (res.json as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty translation response.");
  const parsed = extractJsonBlock(content);
  const out: Record<string, string> = {};
  for (const key of Object.keys(payload)) {
    out[key] = typeof parsed[key] === "string" ? String(parsed[key]) : payload[key];
  }
  return out;
}

export async function translateArticleContentWithAi(
  cfg: TranslationAiConfig,
  targetLocale: string,
  source: ArticleLocaleContent
): Promise<ArticleLocaleContent> {
  const translated = await translateJsonWithAi(cfg, targetLocale, {
    title: source.title,
    excerpt: source.excerpt,
    seoTitle: source.seoTitle || source.title,
    seoDescription: source.seoDescription || source.excerpt,
    contentHtml: source.contentHtml,
  });
  return {
    title: translated.title,
    excerpt: translated.excerpt,
    seoTitle: translated.seoTitle,
    seoDescription: translated.seoDescription,
    contentHtml: translated.contentHtml,
  };
}
