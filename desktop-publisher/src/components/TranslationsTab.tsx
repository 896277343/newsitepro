import React, { useState } from "react";
import { Download, Languages, Sparkles, UploadCloud } from "lucide-react";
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
  const [sourceMap, setSourceMap] = useState<Record<string, string>>({});
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function loadFromSite() {
    if (!site) return;
    setBusy(true);
    try {
      const data = await fetchSiteTranslations(site, targetLocale);
      setSourceMap(data.source);
      setTranslatedMap(data.messages);
      onNotify(`已拉取 ${Object.keys(data.source).length} 条前端文案（语种: ${targetLocale}）`);
    } catch (err) {
      onNotify(`拉取失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusy(false);
    }
  }

  async function runAiTranslation() {
    if (Object.keys(sourceMap).length === 0) {
      onNotify("请先点击「从站点拉取文案」", false);
      return;
    }
    setBusy(true);
    try {
      onSaveTranslationAi(cfg);
      const result = await translateJsonWithAi(cfg, targetLocale, sourceMap);
      setTranslatedMap(result);
      onNotify(`已完成 ${targetLocale} 全量 AI 翻译，可在下方人工校对后推送到前端`);
    } catch (err) {
      onNotify(`翻译失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusy(false);
    }
  }

  async function pushToFrontend() {
    if (!site || Object.keys(translatedMap).length === 0) return;
    setBusy(true);
    try {
      await pushSiteTranslations(site, targetLocale, translatedMap);
      onNotify(`已将 ${targetLocale} 静态词典推送到 ${site.domain} 并即时生效！`);
    } catch (err) {
      onNotify(`推送失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusy(false);
    }
  }

  const keys = Object.keys(sourceMap);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">多语言与翻译 AI 控制台</h2>
        <p className="mt-1 text-sm text-slate-400">
          彻底替代 WordPress Transposh：配置翻译 AI API 与品牌术语保护表，批量翻译并人工微调后直接推送为前端静态 JSON。
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-cyan-400">
          <Languages className="h-4 w-4" />
          <span>翻译 AI API 参数</span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-300">
            翻译 API 地址（OpenAI 兼容）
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
        <label className="block text-xs text-slate-300">
          品牌词 / 专业术语不翻译保护表（逗号分隔）
          <input
            value={cfg.glossary}
            onChange={(e) => setCfg({ ...cfg, glossary: e.target.value })}
            placeholder="KC Induction, KOTRON, IGBT, DSP, PWHT"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            onSaveTranslationAi(cfg);
            onNotify("翻译 AI 参数已保存");
          }}
          className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          保存翻译配置
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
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
          disabled={busy || keys.length === 0}
          onClick={runAiTranslation}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>2. AI 批量翻译</span>
        </button>

        <button
          type="button"
          disabled={busy || keys.length === 0}
          onClick={pushToFrontend}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
        >
          <UploadCloud className="h-3.5 w-3.5" />
          <span>3. 一键推送到前端</span>
        </button>
      </div>

      {keys.length > 0 && (
        <div className="max-h-[460px] overflow-auto rounded-2xl border border-slate-800 bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-800 bg-slate-950 text-slate-400">
              <tr>
                <th className="w-44 px-4 py-2.5">Key</th>
                <th className="w-1/3 px-4 py-2.5">英文原文</th>
                <th className="px-4 py-2.5">{targetLocale.toUpperCase()} 译文（可直接修改）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {keys.map((k) => (
                <tr key={k}>
                  <td className="px-4 py-2 font-mono text-slate-500">{k}</td>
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
        </div>
      )}
    </div>
  );
}
