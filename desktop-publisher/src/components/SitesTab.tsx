import React, { useState } from "react";
import { CheckCircle2, Globe, Plus, Trash2, Wifi } from "lucide-react";
import type { SiteProfile } from "../types";
import { checkSiteHealth } from "../lib/api";

type Props = {
  sites: SiteProfile[];
  activeSiteId: string;
  onSelectSite: (id: string) => void;
  onSaveSites: (sites: SiteProfile[], nextActiveId?: string) => void;
  onNotify: (msg: string, ok?: boolean) => void;
};

export function SitesTab({ sites, activeSiteId, onSelectSite, onSaveSites, onNotify }: Props) {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("https://");
  const [apiKey, setApiKey] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);

  function addSite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !domain.trim() || !apiKey.trim()) return;
    const newSite: SiteProfile = {
      id: `site-${Date.now()}`,
      name: name.trim(),
      domain: domain.trim().replace(/\/$/, ""),
      apiKey: apiKey.trim(),
    };
    onSaveSites([...sites, newSite], newSite.id);
    setName("");
    setDomain("https://");
    setApiKey("");
    onNotify(`已添加站点「${newSite.name}」`);
  }

  async function testConnection(site: SiteProfile) {
    setTestingId(site.id);
    try {
      const info = await checkSiteHealth(site);
      const updated = sites.map((s) =>
        s.id === site.id
          ? {
              ...s,
              lastChecked: new Date().toLocaleTimeString(),
              lastStatus: `连接正常 · ${info.brandName} · ${info.publishedArticleCount} 篇已发布 · 语种: ${info.publishedLocales.join(",")}`,
            }
          : s
      );
      onSaveSites(updated);
      onNotify(`连接成功：${info.brandName} (${info.domain})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const updated = sites.map((s) =>
        s.id === site.id ? { ...s, lastChecked: new Date().toLocaleTimeString(), lastStatus: `连接失败: ${msg}` } : s
      );
      onSaveSites(updated);
      onNotify(`连接失败: ${msg}`, false);
    } finally {
      setTestingId(null);
    }
  }

  function removeSite(id: string) {
    const remaining = sites.filter((s) => s.id !== id);
    onSaveSites(remaining, activeSiteId === id ? remaining[0]?.id || "" : activeSiteId);
    onNotify("已移除站点配置");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">多站点管理</h2>
        <p className="mt-1 text-sm text-slate-400">
          只需输入对应网站的域名和 `.env` 中的 `CMS_API_KEY`，即可直接发布文章、管理翻译和控制前端参数。
        </p>
      </div>

      <form onSubmit={addSite} className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-4">
        <label className="text-xs font-medium text-slate-300">
          站点备注名
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：KC Induction 主站"
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
          />
        </label>
        <label className="text-xs font-medium text-slate-300">
          站点域名（含协议）
          <input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="https://www.kc-induction.com"
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
          />
        </label>
        <label className="text-xs font-medium text-slate-300">
          CMS_API_KEY
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="填入站点 .env 中的密钥"
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-orange-400"
          >
            <Plus className="h-4 w-4" />
            <span>添加站点</span>
          </button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {sites.map((site) => {
          const isActive = site.id === activeSiteId;
          return (
            <div
              key={site.id}
              className={`rounded-2xl border p-5 transition ${
                isActive ? "border-orange-500 bg-slate-900" : "border-slate-800 bg-slate-900/60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-orange-400" />
                    <h3 className="font-semibold text-white">{site.name}</h3>
                    {isActive && (
                      <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
                        当前操作站
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-400">{site.domain}</p>
                </div>

                <button
                  type="button"
                  onClick={() => removeSite(site.id)}
                  className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                  title="删除站点"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {site.lastStatus && (
                <p className="mt-3 rounded-lg bg-slate-950 px-3 py-2 text-xs text-slate-300">
                  [{site.lastChecked}] {site.lastStatus}
                </p>
              )}

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSite(site.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                    isActive
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isActive ? "已选中" : "切换到此站"}</span>
                </button>
                <button
                  type="button"
                  disabled={testingId === site.id}
                  onClick={() => testConnection(site)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                >
                  <Wifi className="h-3.5 w-3.5" />
                  <span>{testingId === site.id ? "测试中..." : "测试连接"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
