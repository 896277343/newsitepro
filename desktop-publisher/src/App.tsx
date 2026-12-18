import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bot, FileText, Globe, Languages, Sliders } from "lucide-react";
import {
  DEFAULT_STUDIO_STATE,
  type AutoPublishJob,
  type StudioState,
} from "./types";
import {
  fetchSiteSettings,
  generateArticleWithAi,
  loadStudioState,
  publishSiteArticle,
  saveStudioState,
  translateArticleContentWithAi,
} from "./lib/api";
import { SitesTab } from "./components/SitesTab";
import { ArticlesTab } from "./components/ArticlesTab";
import { AiAutoTab } from "./components/AiAutoTab";
import { TranslationsTab } from "./components/TranslationsTab";
import { SiteSettingsTab } from "./components/SiteSettingsTab";

type TabId = "articles" | "ai" | "translations" | "settings" | "sites";

export function App() {
  const [state, setState] = useState<StudioState>(DEFAULT_STUDIO_STATE);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<TabId>("articles");
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    void loadStudioState().then((saved) => {
      if (saved) {
        setState({ ...DEFAULT_STUDIO_STATE, ...saved });
      }
      setLoaded(true);
    });
  }, []);

  const persist = useCallback((next: StudioState) => {
    setState(next);
    void saveStudioState(next);
  }, []);

  const notify = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 4500);
  }, []);

  const appendLog = useCallback(
    (siteName: string, action: string, success: boolean, detail: string) => {
      const cur = stateRef.current;
      const entry = {
        id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        time: new Date().toLocaleTimeString(),
        siteName,
        action,
        success,
        detail,
      };
      persist({ ...cur, logs: [entry, ...cur.logs].slice(0, 100) });
    },
    [persist]
  );

  const runJob = useCallback(
    async (job: AutoPublishJob) => {
      const cur = stateRef.current;
      const targetSite = cur.sites.find((s) => s.id === job.siteId);
      if (!targetSite) {
        notify("任务对应的目标站点不存在", false);
        return;
      }
      const topic = job.topics[0];
      if (!topic) {
        notify(`任务「${job.name}」的选题队列已全部发布完成`, false);
        return;
      }

      try {
        const draft = await generateArticleWithAi(cur.aiWriter, topic);
        const locales: Record<
          string,
          { title: string; excerpt: string; contentHtml: string; seoTitle?: string; seoDescription?: string }
        > = {
          en: {
            title: draft.title,
            excerpt: draft.excerpt,
            contentHtml: draft.contentHtml,
            seoTitle: draft.seoTitle,
            seoDescription: draft.seoDescription,
          },
        };

        if (job.autoTranslate && cur.translationAi.apiKey) {
          const siteSettings = await fetchSiteSettings(targetSite).catch(() => null);
          const langs = (siteSettings?.publishedLocales || []).filter((l) => l !== "en");
          for (const lang of langs) {
            locales[lang] = await translateArticleContentWithAi(cur.translationAi, lang, locales.en);
          }
        }

        const saved = await publishSiteArticle(targetSite, {
          status: job.publishStatus,
          category: job.category,
          tags: draft.tags,
          locales,
        });

        const nextJobs = stateRef.current.jobs.map((j) =>
          j.id === job.id
            ? {
                ...j,
                topics: j.topics.slice(1),
                lastRunAt: new Date().toLocaleString(),
                lastResult: `成功发布 /blog/${saved.slug}`,
              }
            : j
        );
        persist({ ...stateRef.current, jobs: nextJobs });
        appendLog(targetSite.name, `定时任务:${job.name}`, true, `/blog/${saved.slug}`);
        notify(`定时任务完成：已发布 /blog/${saved.slug}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const nextJobs = stateRef.current.jobs.map((j) =>
          j.id === job.id
            ? { ...j, lastRunAt: new Date().toLocaleString(), lastResult: `失败: ${msg}` }
            : j
        );
        persist({ ...stateRef.current, jobs: nextJobs });
        appendLog(targetSite.name, `定时任务:${job.name}`, false, msg);
        notify(`任务执行失败: ${msg}`, false);
      }
    },
    [appendLog, notify, persist]
  );

  // Background scheduler tick every 60s
  useEffect(() => {
    if (!loaded) return;
    const timer = setInterval(() => {
      const now = Date.now();
      for (const job of stateRef.current.jobs) {
        if (!job.enabled || job.topics.length === 0) continue;
        const lastMs = job.lastRunAt ? Date.parse(job.lastRunAt) : 0;
        if (!lastMs || now - lastMs >= job.intervalMinutes * 60_000) {
          void runJob(job);
          break; // run one per tick
        }
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [loaded, runJob]);

  const activeSite = state.sites.find((s) => s.id === state.activeSiteId) || state.sites[0];

  const navItems: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "articles", label: "文章编辑器", icon: FileText },
    { id: "ai", label: "AI & FastGPT", icon: Bot },
    { id: "translations", label: "多语言 & 翻译", icon: Languages },
    { id: "settings", label: "前端站点参数", icon: Sliders },
    { id: "sites", label: "站点管理", icon: Globe },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-800 bg-[#050b14]">
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2 font-bold tracking-wide text-white">
            <span className="h-5 w-1.5 rounded-full bg-orange-500" />
            <span>Site Publisher</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">多站发布 · AI 控站中心</p>
        </div>

        {/* Active Site Switcher */}
        <div className="border-b border-slate-800 p-3">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            当前操作站点
            <select
              value={activeSite?.id || ""}
              onChange={(e) => persist({ ...state, activeSiteId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-orange-500"
            >
              {state.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {activeSite && <p className="mt-1.5 truncate font-mono text-[10px] text-slate-500">{activeSite.domain}</p>}
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                tab === id
                  ? "bg-orange-500 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-800 px-4 py-3 text-[11px] text-slate-500">
          已配置站点：{state.sites.length} · 定时任务：{state.jobs.filter((j) => j.enabled).length}
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative flex-1 overflow-y-auto p-6 lg:p-8">
        {toast && (
          <div
            className={`fixed right-6 top-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-xl ${
              toast.ok
                ? "border-emerald-500/40 bg-emerald-950 text-emerald-200"
                : "border-red-500/40 bg-red-950 text-red-200"
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="mx-auto max-w-6xl">
          {tab === "articles" && (
            <ArticlesTab
              site={activeSite}
              aiWriter={state.aiWriter}
              translationAi={state.translationAi}
              onNotify={notify}
              onLog={(action, ok, detail) => appendLog(activeSite?.name || "", action, ok, detail)}
            />
          )}
          {tab === "ai" && (
            <AiAutoTab
              site={activeSite}
              sites={state.sites}
              aiWriter={state.aiWriter}
              jobs={state.jobs}
              logs={state.logs}
              onSaveAiWriter={(aiWriter) => persist({ ...state, aiWriter })}
              onSaveJobs={(jobs) => persist({ ...state, jobs })}
              onRunJobNow={runJob}
              onNotify={notify}
            />
          )}
          {tab === "translations" && (
            <TranslationsTab
              site={activeSite}
              translationAi={state.translationAi}
              onSaveTranslationAi={(translationAi) => persist({ ...state, translationAi })}
              onNotify={notify}
            />
          )}
          {tab === "settings" && <SiteSettingsTab site={activeSite} onNotify={notify} />}
          {tab === "sites" && (
            <SitesTab
              sites={state.sites}
              activeSiteId={state.activeSiteId}
              onSelectSite={(id) => persist({ ...state, activeSiteId: id })}
              onSaveSites={(sites, nextActiveId) =>
                persist({ ...state, sites, activeSiteId: nextActiveId ?? state.activeSiteId })
              }
              onNotify={notify}
            />
          )}
        </div>
      </main>
    </div>
  );
}
