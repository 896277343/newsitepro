import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyCmsAuth, revalidateCmsContent } from "@/lib/cms/auth";
import { listArticles, sanitizeSlug, upsertArticle, type ArticleLocaleContent } from "@/lib/cms/storage";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

const localeContentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(500).optional().default(""),
  contentHtml: z.string().trim().min(1),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(320).optional(),
});

// Accepts either full multi-locale payload OR simple FastGPT payload ({ title, content, ... })
const createArticleSchema = z.object({
  slug: z.string().trim().max(140).optional(),
  status: z.enum(["draft", "published"]).optional().default("published"),
  category: z.string().trim().max(80).optional().default("Engineering"),
  tags: z.union([z.array(z.string().trim().max(50)), z.string()]).optional().default([]),
  coverImage: z.string().trim().max(500).optional().default(""),
  author: z.string().trim().max(80).optional(),
  publishedAt: z.string().optional(),
  locales: z.record(z.string(), localeContentSchema).optional(),
  // Flat shorthand fields for FastGPT / Zapier / n8n HTTP nodes:
  locale: z.string().trim().max(10).optional().default(DEFAULT_LOCALE),
  title: z.string().trim().max(200).optional(),
  excerpt: z.string().trim().max(500).optional(),
  content: z.string().optional(),
  contentHtml: z.string().optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(320).optional(),
});

function markdownToSimpleHtml(text: string): string {
  if (/<(p|h1|h2|h3|ul|ol|div|article|section)\b/i.test(text)) {
    return text;
  }
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inList = false;

  const inlineFormat = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      continue;
    }
    if (line.startsWith("### ")) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h3>${inlineFormat(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h2>${inlineFormat(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h2>${inlineFormat(line.slice(2))}</h2>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) { out.push("<ul>"); inList = true; }
      out.push(`<li>${inlineFormat(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<p>${inlineFormat(line)}</p>`);
    }
  }
  if (inList) out.push("</ul>");
  return out.join("\n");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export async function GET(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category") || undefined;
  const search = searchParams.get("search") || undefined;

  const articles = listArticles({
    status: status === "draft" || status === "published" ? status : undefined,
    category,
    search,
  });
  return NextResponse.json({ articles, total: articles.length });
}

export async function POST(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const locales: Record<string, ArticleLocaleContent> = { ...(data.locales || {}) };

  if (data.title && (data.contentHtml || data.content)) {
    const html = markdownToSimpleHtml(data.contentHtml || data.content || "");
    const excerpt = data.excerpt || stripTags(html).slice(0, 180);
    locales[data.locale || DEFAULT_LOCALE] = {
      title: data.title,
      excerpt,
      contentHtml: html,
      seoTitle: data.seoTitle || data.title,
      seoDescription: data.seoDescription || excerpt.slice(0, 160),
    };
  }

  if (Object.keys(locales).length === 0) {
    return NextResponse.json(
      { error: "Provide either `locales` map or flat `title` + `content`/`contentHtml`." },
      { status: 400 }
    );
  }

  // Ensure every locale has an excerpt
  for (const key of Object.keys(locales)) {
    if (!locales[key].excerpt) {
      locales[key].excerpt = stripTags(locales[key].contentHtml).slice(0, 180);
    }
  }

  const primaryTitle = locales[DEFAULT_LOCALE]?.title || Object.values(locales)[0]?.title || "article";
  const slug = sanitizeSlug(data.slug || primaryTitle);
  const tags = Array.isArray(data.tags)
    ? data.tags.filter(Boolean)
    : data.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

  const saved = upsertArticle({
    slug,
    status: data.status,
    category: data.category,
    tags,
    coverImage: data.coverImage,
    author: data.author || "",
    publishedAt: data.publishedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    locales,
  });

  revalidateCmsContent(saved.slug);
  return NextResponse.json({ ok: true, article: saved }, { status: 201 });
}
