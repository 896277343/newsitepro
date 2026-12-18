import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Languages,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AiWriterConfig,
  ArticleLocaleContent,
  ArticleRecord,
  SiteProfile,
  TranslationAiConfig,
} from "../types";
import {
  deleteSiteArticle,
  fetchSiteArticles,
  fetchSiteSettings,
  generateArticleWithAi,
  localizeExternalImage,
  openUrlExternal,
  publishSiteArticle,
  translateArticleContentWithAi,
  uploadSiteImage,
} from "../lib/api";
import { RichEditor } from "./RichEditor";

type Props = {
  site: SiteProfile | undefined;
  aiWriter: AiWriterConfig;
  translationAi: TranslationAiConfig;
  onNotify: (msg: string, ok?: boolean) => void;
  onLog: (action: string, success: boolean, detail: string) => void;
};

const emptyLocaleContent = (): ArticleLocaleContent => ({
  title: "",
  excerpt: "",
  contentHtml: "<p></p>",
  seoTitle: "",
  seoDescription: "",
});

export function ArticlesTab({ site, aiWriter, translationAi, onNotify, onLog }: Props) {
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishedLocales, setPublishedLocales] = useState<string[]>(["en"]);
  const [editing, setEditing] = useState<ArticleRecord | null>(null);
  const [activeLocale, setActiveLocale] = useState("en");
  const [tagsInput, setTagsInput] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [busyAi, setBusyAi] = useState(false);
  const [busyTranslate, setBusyTranslate] = useState(false);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    if (!site) return;
    setLoading(true);
    try {
      const [list, settings] = await Promise.all([
        fetchSiteArticles(site),
        fetchSiteSettings(site).catch(() => null),
      ]);
      setArticles(list);
      if (settings?.publishedLocales?.length) {
        setPublishedLocales(settings.publishedLocales);
      }
    } catch (err) {
      onNotify(`拉取文章列表失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditing(null);
    void refresh();
  }, [site?.id]);

  function startNewArticle() {
    const now = new Date().toISOString();
    setEditing({
      slug: "",
      status: "draft",
      category: "Engineering",
      tags: [],
      coverImage: "",
      author: site?.name || "",
      publishedAt: now,
      updatedAt: now,
      locales: { en: emptyLocaleContent() },
    });
    setActiveLocale("en");
    setTagsInput("");
  }

  function openEditor(article: ArticleRecord) {
    setEditing({ ...article, locales: { ...article.locales } });
    setActiveLocale("en");
    setTagsInput(article.tags.join(", "));
  }

  function updateCurrentLocale(patch: Partial<ArticleLocaleContent>) {
    if (!editing) return;
    const current = editing.locales[activeLocale] || emptyLocaleContent();
    setEditing({
      ...editing,
      locales: {
        ...editing.locales,
        [activeLocale]: { ...current, ...patch },
      },
    });
  }

  async function handleSave(statusOverride?: "draft" | "published") {
    if (!site || !editing) return;
    const enTitle = editing.locales.en?.title?.trim() || Object.values(editing.locales)[0]?.title?.trim();
    if (!enTitle) {
      onNotify("请至少填写文章标题", false);
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<ArticleRecord> = {
        ...editing,
        status: statusOverride || editing.status,
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const saved = await publishSiteArticle(site, payload);
      setEditing(saved);
      onNotify(saved.status === "published" ? `文章已发布：/blog/${saved.slug}` : `草稿已保存：${saved.slug}`);
      onLog(saved.status === "published" ? "发布文章" : "保存草稿", true, `${saved.slug} (${Object.keys(saved.locales).join(",")})`);
      void refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onNotify(`发布失败: ${msg}`, false);
      onLog("发布文章", false, msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(slug: string) {
    if (!site || !window.confirm(`确定删除文章「${slug}」吗？`)) return;
    try {
      await deleteSiteArticle(site, slug);
      onNotify(`已删除：${slug}`);
      void refresh();
    } catch (err) {
      onNotify(`删除失败: ${err instanceof Error ? err.message : String(err)}`, false);
    }
  }

  async function handleAiDraft() {
    if (!aiTopic.trim()) {
      onNotify("请输入要生成的文章主题或关键词", false);
      return;
    }
    setBusyAi(true);
    try {
      const result = await generateArticleWithAi(aiWriter, aiTopic.trim());
      updateCurrentLocale({
        title: result.title,
        excerpt: result.excerpt,
        seoTitle: result.seoTitle,
        seoDescription: result.seoDescription,
        contentHtml: result.contentHtml,
      });
      if (result.tags.length > 0) setTagsInput(result.tags.join(", "));
      onNotify("AI / FastGPT 初稿已生成，可直接编辑或发布");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), false);
    } finally {
      setBusyAi(false);
    }
  }

  async function handleTranslateArticle() {
    if (!editing?.locales.en?.title) {
      onNotify("请先完成英文主版本文章内容", false);
      return;
    }
    const targetLocales = publishedLocales.filter((l) => l !== "en");
    if (targetLocales.length === 0) {
      onNotify("当前站点仅启用了 en，请先在「前端站点参数」开启其他语种", false);
      return;
    }
    setBusyTranslate(true);
    try {
      const nextLocales = { ...editing.locales };
      for (const loc of targetLocales) {
        nextLocales[loc] = await translateArticleContentWithAi(translationAi, loc, editing.locales.en);
      }
      setEditing({ ...editing, locales: nextLocales });
      onNotify(`已完成 ${targetLocales.join(", ")} 语种 AI 翻译，可切换标签检查后发布`);
    } catch (err) {
      onNotify(`翻译失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusyTranslate(false);
    }
  }

  if (!site) {
    return <div className="text-slate-400">请先在「站点管理」添加并选择一个目标网站。</div>;
  }

  if (editing) {
    const locContent = editing.locales[activeLocale] || emptyLocaleContent();
    const seoTitleLen = (locContent.seoTitle || locContent.title || "").length;
    const seoDescLen = (locContent.seoDescription || locContent.excerpt || "").length;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回文章列表</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyTranslate}
              onClick={handleTranslateArticle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
            >
              <Languages className="h-4 w-4" />
              <span>{busyTranslate ? "AI 翻译中..." : "AI 翻译到全部已启用语种"}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("draft")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>存为草稿</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("published")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{saving ? "发布中..." : "立即发布到网站"}</span>
            </button>
          </div>
        </div>

        {/* AI Writer Quick Bar */}
        <div className="flex flex-col gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3.5 sm:flex-row sm:items-center">
          <Sparkles className="h-4 w-4 shrink-0 text-orange-400" />
          <input
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="输入文章主题/关键词（如：How to choose frequency for induction shaft hardening），一键调用 FastGPT/AI 写初稿..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
          />
          <button
            type="button"
            disabled={busyAi}
            onClick={handleAiDraft}
            className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
          >
            {busyAi ? "生成中..." : "AI 生成初稿"}
          </button>
        </div>

        {/* Locale Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2">
          {publishedLocales.map((loc) => {
            const hasContent = Boolean(editing.locales[loc]?.title);
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setActiveLocale(loc)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition ${
                  activeLocale === loc
                    ? "bg-orange-500 text-slate-950"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {loc} {hasContent ? "●" : "○"}
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <input
              value={locContent.title}
              onChange={(e) => updateCurrentLocale({ title: e.target.value })}
              placeholder={`输入 [${activeLocale.toUpperCase()}] 文章标题...`}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-lg font-semibold text-white outline-none focus:border-orange-500"
            />

            <RichEditor
              value={locContent.contentHtml}
              onChange={(html) => updateCurrentLocale({ contentHtml: html })}
              articleTitle={locContent.title || editing.slug}
              siteDomain={site.domain}
              onUploadImage={async (file, seoName) => {
                const uploaded = await uploadSiteImage(site, file, seoName);
                return uploaded.absoluteUrl;
              }}
              onLocalizeExternalImage={async (url, seoName) => {
                const uploaded = await localizeExternalImage(site, url, seoName);
                return uploaded.absoluteUrl;
              }}
              onNotify={onNotify}
            />
          </div>

          {/* WordPress-style Right Inspector */}
          <aside className="space-y-4">
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">发布属性</h3>
              <label className="block text-xs text-slate-400">
                URL Slug（留空自动按标题生成）
                <input
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="induction-hardening-guide"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-white"
                />
              </label>
              <label className="block text-xs text-slate-400">
                分类
                <input
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
              </label>
              <label className="block text-xs text-slate-400">
                标签（逗号分隔）
                <input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="hardening, IGBT, coil design"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
              </label>
              <label className="block text-xs text-slate-400">
                封面图 URL
                <div className="mt-1 flex gap-1.5">
                  <input
                    value={editing.coverImage}
                    onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                    placeholder="https://... 或点击上传"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-slate-200 hover:bg-slate-700">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const coverSeoName = (editing.slug || locContent.title || f.name) + "-cover";
                          const up = await uploadSiteImage(site, f, coverSeoName);
                          setEditing({ ...editing, coverImage: up.url });
                          onNotify(`封面图已上传：${up.url}`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : "上传失败", false);
                        }
                      }}
                    />
                  </label>
                </div>
              </label>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                SEO 设置 ({activeLocale.toUpperCase()})
              </h3>
              <label className="block text-xs text-slate-400">
                摘要 (Excerpt)
                <textarea
                  rows={2}
                  value={locContent.excerpt}
                  onChange={(e) => updateCurrentLocale({ excerpt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
              </label>
              <label className="block text-xs text-slate-400">
                <span className="flex justify-between">
                  <span>SEO Title</span>
                  <span className={seoTitleLen > 62 ? "text-amber-400" : "text-emerald-400"}>{seoTitleLen}/60</span>
                </span>
                <input
                  value={locContent.seoTitle || ""}
                  onChange={(e) => updateCurrentLocale({ seoTitle: e.target.value })}
                  placeholder="留空默认使用文章标题"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
              </label>
              <label className="block text-xs text-slate-400">
                <span className="flex justify-between">
                  <span>Meta Description</span>
                  <span className={seoDescLen > 160 ? "text-amber-400" : "text-emerald-400"}>{seoDescLen}/160</span>
                </span>
                <textarea
                  rows={3}
                  value={locContent.seoDescription || ""}
                  onChange={(e) => updateCurrentLocale({ seoDescription: e.target.value })}
                  placeholder="建议 130–160 字符"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">文章管理 · {site.name}</h2>
          <p className="mt-1 text-xs text-slate-400">目标站：{site.domain}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>刷新</span>
          </button>
          <button
            type="button"
            onClick={startNewArticle}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400"
          >
            <Plus className="h-4 w-4" />
            <span>写新文章</span>
          </button>
        </div>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-12 text-center text-sm text-slate-400">
          暂无文章。点击右上角「写新文章」手动编辑，或通过「AI & FastGPT 自动发布」批量生成发布。
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">标题 / Slug</th>
                <th className="px-4 py-3">分类</th>
                <th className="px-4 py-3">状态</th>
                <th className="px-4 py-3">已翻译语种</th>
                <th className="px-4 py-3">更新时间</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {articles.map((art) => {
                const title = art.locales.en?.title || Object.values(art.locales)[0]?.title || art.slug;
                return (
                  <tr key={art.slug} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEditor(art)}
                        className="text-left font-medium text-white hover:text-orange-400"
                      >
                        {title}
                      </button>
                      <div className="font-mono text-xs text-slate-500">/blog/{art.slug}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{art.category}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          art.status === "published"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {art.status === "published" ? "已发布" : "草稿"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-cyan-300">
                      {Object.keys(art.locales).join(", ")}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {new Date(art.updatedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {art.status === "published" && (
                          <button
                            type="button"
                            onClick={() => openUrlExternal(`${site.domain.replace(/\/$/, "")}/blog/${art.slug}`)}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            title="在浏览器查看线上文章"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(art.slug)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                          title="删除"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
