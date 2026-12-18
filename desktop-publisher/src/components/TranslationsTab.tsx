import React, { useRef, useState } from "react";
import { Download, Languages, Search, Sparkles, Square, UploadCloud } from "lucide-react";
import { ALL_LOCALES, type SiteProfile, type TranslationAiConfig } from "../types";
import { fetchSiteTranslations, pushSiteTranslations, translateJsonWithAi } from "../lib/api";

type Props = {
  site: SiteProfile | undefined;
  translationAi: TranslationAiConfig;
  onSaveTranslationAi: (cfg: TranslationAiConfig) => void;
  onNotify: (msg: string, ok?: boolean) => void;
};

export function TranslationsTab({ site, translationAi, onSaveTranslationAi, onNotify }: Props) {
  const [cfg, setCfg] = useState<TranslationAiConfig>(translationAi);
  const [targetLocale, setTargetLocale] = useState("de");
  const [batchSize, setBatchSize] = useState(40);
  const [sourceMap, setSourceMap] = useState<Record<string, string>>({});
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [searchText, setSearchText] = useState("");
  const [onlyUntranslated, setOnlyUntranslated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; batch: number; totalBatches: number } | null>(null);
  const abortRef = useRef(false);

  async function loadFromSite() {
    if (!site) return;
    setBusy(true);
    try {
      const data = await fetchSiteTranslations(site, targetLocale);
      setSourceMap(data.source);
      setTranslatedMap(data.messages);
      const total = Object.keys(data.source).length;
      const untranslated = Object.keys(data.source).filter(
        (k) => !data.messages[k] || data.messages[k].trim() === data.source[k].trim()
      ).length;
      onNotify(`已拉取 ${total} 条前端文案（语种: ${targetLocale.toUpperCase()}，待翻译 ${untranslated} 条）`);
    } catch (err) {
      onNotify(`拉取失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusy(false);
    }
  }

  async function runBatchTranslation(incremental: boolean) {
    const allKeys = Object.keys(sourceMap);
    if (allKeys.length === 0) {
      onNotify("请先点击「1. 从站点拉取文案」", false);
      return;
    }

    const pendingKeys = incremental
      ? allKeys.filter((k) => !translatedMap[k] || translatedMap[k].trim() === sourceMap[k].trim())
      : allKeys;

    if (pendingKeys.length === 0) {
      onNotify("当前语种所有词条均已翻译，无需增量补翻！");
      return;
    }

    onSaveTranslationAi(cfg);
    setBusy(true);
    abortRef.current = false;

    const size = Math.max(10, Math.min(80, Number(batchSize) || 40));
    const batches: string[][] = [];
    for (let i = 0; i < pendingKeys.length; i += size) {
      batches.push(pendingKeys.slice(i, i + size));
    }

    let working = { ...translatedMap };
    let completedKeys = 0;
    setProgress({ done: 0, total: pendingKeys.length, batch: 0, totalBatches: batches.length });

    try {
      for (let b = 0; b < batches.length; b++) {
        if (abortRef.current) {
          onNotify(`已手动停止翻译（已完成 ${completedKeys}/${pendingKeys.length} 条，已保留进度可直接推送）`, false);
          break;
        }
        const batchKeys = batches[b];
        const batchPayload: Record<string, string> = {};
        for (const k of batchKeys) batchPayload[k] = sourceMap[k];

        setProgress({ done: completedKeys, total: pendingKeys.length, batch: b + 1, totalBatches: batches.length });
        const translatedBatch = await translateJsonWithAi(cfg, targetLocale, batchPayload);
        working = { ...working, ...translatedBatch };
        setTranslatedMap(working);
        completedKeys += batchKeys.length;
        setProgress({ done: completedKeys, total: pendingKeys.length, batch: b + 1, totalBatches: batches.length });
      }

      if (!abortRef.current) {
        onNotify(
          `完成 ${targetLocale.toUpperCase()} ${incremental ? "增量补翻" : "全量翻译"}（共 ${completedKeys} 条），点击「3. 一键推送到前端」立即生效！`
        );
      }
    } catch (err) {
      onNotify(
        `第 ${progress?.batch || 1} 批翻译中断（已完成 ${completedKeys} 条已保留，可点增量补翻继续）: ${
          err instanceof Error ? err.message : String(err)
        }`,
        false
      );
    } finally {
      setBusy(false);
    }
  }

  async function pushToFrontend() {
    if (!site || Object.keys(translatedMap).length === 0) return;
    setBusy(true);
    try {
      await pushSiteTranslations(site, targetLocale, translatedMap);
      onNotify(`已将 ${targetLocale.toUpperCase()} 共 ${Object.keys(translatedMap).length} 条静态词典推送到 ${site.domain} 并即时生效！`);
    } catch (err) {
      onNotify(`推送失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusy(false);
    }
  }

  const allKeys = Object.keys(sourceMap);
  const untranslatedCount = allKeys.filter(
    (k) => !translatedMap[k] || translatedMap[k].trim() === sourceMap[k].trim()
  ).length;

  const filteredKeys = allKeys.filter((k) => {
    if (onlyUntranslated && translatedMap[k] && translatedMap[k].trim() !== sourceMap[k].trim()) {
      return false;
    }
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      return (
        k.toLowerCase().includes(q) ||
        sourceMap[k].toLowerCase().includes(q) ||
        (translatedMap[k] || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pct = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">多语言与翻译 AI 控制台</h2>
        <p className="mt-1 text-sm text-slate-400">
          支持自动分批翻译、实时进度条与增量补翻（兼容 Chat Completions 与原生 Responses API），翻完一键推送为前端静态 JSON。
        </p>
      </div>

      {/* Translation AI Config */}
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-cyan-400">
          <Languages className="h-4 w-4" />
          <span>翻译 AI API 参数</span>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <label className="text-xs text-slate-300 md:col-span-2">
            翻译 API 地址（自动兼容 /v1/chat/completions 与 /v1/responses）
            <input
              value={cfg.apiUrl}
              onChange={(e) => setCfg({ ...cfg, apiUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="text-xs text-slate-300">
            API Key
            <input
              type="password"
              value={cfg.apiKey}
              onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="text-xs text-slate-300">
            模型 (Model)
            <input
              value={cfg.model}
              onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_160px_auto]">
          <label className="block text-xs text-slate-300">
            品牌词 / 专业术语不翻译保护表（逗号分隔）
            <input
              value={cfg.glossary}
              onChange={(e) => setCfg({ ...cfg, glossary: e.target.value })}
              placeholder="SF6, GIS, UHV, IEC, KC Induction, KOTRON, IGBT, DSP"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            每批翻译条数
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              <option value={20}>20 条/批（最稳）</option>
              <option value={40}>40 条/批（推荐）</option>
              <option value={60}>60 条/批（较快）</option>
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                onSaveTranslationAi(cfg);
                onNotify("翻译 AI 参数已保存");
              }}
              className="w-full rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
            >
              保存配置
            </button>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span>目标语言：</span>
          <select
            value={targetLocale}
            onChange={(e) => setTargetLocale(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            {ALL_LOCALES.filter((l) => l.code !== "en").map((l) => (
              <option key={l.code} value={l.code}>
                {l.code.toUpperCase()} - {l.name} ({l.region})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={busy || !site}
          onClick={loadFromSite}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>1. 从站点拉取文案</span>
        </button>

        <button
          type="button"
          disabled={busy || allKeys.length === 0}
          onClick={() => void runBatchTranslation(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>2a. 增量补翻 ({untranslatedCount} 条未翻)</span>
        </button>

        <button
          type="button"
          disabled={busy || allKeys.length === 0}
          onClick={() => void runBatchTranslation(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>2b. 全量重翻 ({allKeys.length})</span>
        </button>

        {busy && progress && (
          <button
            type="button"
            onClick={() => {
              abortRef.current = true;
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/30"
          >
            <Square className="h-3.5 w-3.5" />
            <span>停止</span>
          </button>
        )}

        <button
          type="button"
          disabled={busy || allKeys.length === 0}
          onClick={pushToFrontend}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
        >
          <UploadCloud className="h-3.5 w-3.5" />
          <span>3. 一键推送到前端</span>
        </button>
      </div>

      {/* Progress Bar */}
      {progress && (
        <div className="space-y-2 rounded-xl border border-cyan-500/30 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-cyan-300">
              分批翻译进度：第 {progress.batch} / {progress.totalBatches} 批（已完成 {progress.done} / {progress.total} 条）
            </span>
            <span className="font-mono font-bold text-white">{pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-orange-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Search & Filter + Editable Table */}
      {allKeys.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-60">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="搜索 Key、英文原文或译文..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-orange-500"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={onlyUntranslated}
                onChange={(e) => setOnlyUntranslated(e.target.checked)}
                className="accent-orange-500"
              />
              <span>仅显示未翻译 ({untranslatedCount})</span>
            </label>
            <span className="text-xs text-slate-400">
              显示 {filteredKeys.length} / {allKeys.length} 条
            </span>
          </div>

          <div className="max-h-[460px] overflow-auto rounded-2xl border border-slate-800 bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-800 bg-slate-950 text-slate-400">
                <tr>
                  <th className="w-40 px-4 py-2.5">Key</th>
                  <th className="w-1/3 px-4 py-2.5">英文原文</th>
                  <th className="px-4 py-2.5">{targetLocale.toUpperCase()} 译文（可直接修改）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredKeys.slice(0, 300).map((k) => (
                  <tr key={k}>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-500">{k}</td>
                    <td className="px-4 py-2 text-slate-300">{sourceMap[k]}</td>
                    <td className="px-4 py-2">
                      <input
                        value={translatedMap[k] || ""}
                        onChange={(e) => setTranslatedMap({ ...translatedMap, [k]: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-orange-500"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredKeys.length > 300 && (
              <div className="border-t border-slate-800 p-3 text-center text-xs text-slate-400">
                为保证界面流畅，表格仅展示前 300 条（可用上方搜索框定位任意词条；翻译和推送会覆盖全部 {allKeys.length} 条）。
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
