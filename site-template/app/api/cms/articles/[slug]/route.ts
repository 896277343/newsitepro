import { NextRequest, NextResponse } from "next/server";
import { verifyCmsAuth, revalidateCmsContent } from "@/lib/cms/auth";
import { deleteArticle, getArticleBySlug, upsertArticle, type ArticleRecord } from "@/lib/cms/storage";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const { slug } = await context.params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }
  return NextResponse.json({ article });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const { slug } = await context.params;
  let body: Partial<ArticleRecord>;
  try {
    body = (await request.json()) as Partial<ArticleRecord>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const existing = getArticleBySlug(slug);
  const saved = upsertArticle({
    slug,
    status: body.status || existing?.status || "published",
    category: body.category || existing?.category || "Engineering",
    tags: Array.isArray(body.tags) ? body.tags : existing?.tags || [],
    coverImage: body.coverImage ?? existing?.coverImage ?? "",
    author: body.author || existing?.author || "",
    publishedAt: body.publishedAt || existing?.publishedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    locales: {
      ...(existing?.locales || {}),
      ...(body.locales || {}),
    },
  });

  revalidateCmsContent(saved.slug);
  return NextResponse.json({ ok: true, article: saved });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const { slug } = await context.params;
  const removed = deleteArticle(slug);
  if (!removed) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }
  revalidateCmsContent(slug);
  return NextResponse.json({ ok: true, deleted: slug });
}
