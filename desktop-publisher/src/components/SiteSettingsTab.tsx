import React, { useEffect, useState } from "react";
import { Plus, RefreshCw, Save, Sliders } from "lucide-react";
import { ALL_LOCALES, type CustomLocaleItem, type SiteProfile, type SiteSettings } from "../types";
import { fetchSiteSettings, updateSiteSettings } from "../lib/api";

type Props = {
  site: SiteProfile | undefined;
  onNotify: (msg: string, ok?: boolean) => void;
};

export function SiteSettingsTab({ site, onNotify }: Props) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [socialInput, setSocialInput] = useState("");
  const [glossaryInput, setGlossaryInput] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newRegion, setNewRegion] = useState("");
  const [newRtl, setNewRtl] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    if (!site) return;
    setLoading(true);
    try {
      const s = await fetchSiteSettings(site);
      setSettings(s);
      setSocialInput(s.socialLinks.join("\n"));
      setGlossaryInput(s.seo.brandGlossary.join(", "));
    } catch (err) {
      onNotify(`读取站点参数失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSettings(null);
    void load();
  }, [site?.id]);

  function toggleLocale(code: string) {
    if (!settings || code === "en") return;
    const exists = settings.publishedLocales.includes(code);
    const next = exists
      ? settings.publishedLocales.filter((l) => l !== code)
      : [...settings.publishedLocales, code];
    setSettings({ ...settings, publishedLocales: next });
  }

  function addCustomLocale() {
    if (!settings) return;
    const code = newCode.trim().toLowerCase();
    if (!/^[a-z]{2,3}(-[a-z]{2})?$/.test(code)) {
      onNotify("语言代码格式如 vi / th / pl / zh-tw（2-3位字母）", false);
      return;
    }
    const customList = settings.customLocales || [];
    if (!ALL_LOCALES.some((l) => l.code === code) && !customList.some((l) => l.code === code)) {
      const item: CustomLocaleItem = {
        code,
        name: newName.trim() || code.toUpperCase(),
        region: newRegion.trim() || "Custom",
        dir: newRtl ? "rtl" : "ltr",
      };
      setSettings({
        ...settings,
        customLocales: [...customList, item],
        publishedLocales: settings.publishedLocales.includes(code)
          ? settings.publishedLocales
          : [...settings.publishedLocales, code],
      });
    } else if (!settings.publishedLocales.includes(code)) {
      setSettings({ ...settings, publishedLocales: [...settings.publishedLocales, code] });
    }
    setNewCode("");
    setNewName("");
    setNewRegion("");
    setNewRtl(false);
    onNotify(`已添加并勾选语言 ${code.toUpperCase()}，点击右上角「保存并立即同步到前端」生效`);
  }

  const mergedLocales: CustomLocaleItem[] = [
    ...ALL_LOCALES,
    ...(settings?.customLocales || []).filter((c) => !ALL_LOCALES.some((b) => b.code === c.code)),
  ];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!site || !settings) return;
    setSaving(true);
    try {
      const updated = await updateSiteSettings(site, {
        ...settings,
        socialLinks: socialInput
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        seo: {
          ...settings.seo,
          brandGlossary: glossaryInput
            .split(",")
            .map((g) => g.trim())
            .filter(Boolean),
        },
      });
      setSettings(updated);
      onNotify(`已同步前端配置到 ${site.domain}，1 秒生效！`);
    } catch (err) {
      onNotify(`同步失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setSaving(false);
    }
  }

  if (!site) return <div className="text-slate-400">请先选择一个站点。</div>;
  if (!settings) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-400">{loading ? "正在从站点读取配置..." : "尚未读取到站点参数。"}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>重新读取</span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">前端站点参数远程控制 · {site.name}</h2>
          <p className="mt-1 text-xs text-slate-400">
            修改并保存后直接通过 API 写入 VPS 持久化配置并触发 Next.js 全站刷新，无需 SSH 或重新发版。
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "同步中..." : "保存并立即同步到前端"}</span>
        </button>
      </div>

      {/* Country / Locale Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-orange-400">
          <Sliders className="h-4 w-4" />
          <span>开放国家 / 语种控制（勾选后自动更新导航、Hreflang 与 Sitemap）</span>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {mergedLocales.map((loc) => {
            const checked = settings.publishedLocales.includes(loc.code);
            return (
              <label
                key={loc.code}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                  checked
                    ? "border-orange-500/60 bg-orange-500/10 text-white"
                    : "border-slate-800 bg-slate-950 text-slate-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={loc.code === "en"}
                  onChange={() => toggleLocale(loc.code)}
                  className="accent-orange-500"
                />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{loc.code.toUpperCase()} · {loc.name}</div>
                  <div className="text-[11px] text-slate-400">{loc.region}</div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Add Custom Language */}
        <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-800 pt-4">
          <label className="text-[11px] text-slate-400">
            自定义语言代码
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="如 ms / uk / fa"
              className="mt-1 block w-28 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white"
            />
          </label>
          <label className="text-[11px] text-slate-400">
            显示名称
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="如 Bahasa Melayu"
              className="mt-1 block w-40 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            />
          </label>
          <label className="text-[11px] text-slate-400">
            国家/地区
            <input
              value={newRegion}
              onChange={(e) => setNewRegion(e.target.value)}
              placeholder="如 Malaysia"
              className="mt-1 block w-32 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            />
          </label>
          <label className="flex items-center gap-1.5 pb-2 text-xs text-slate-300">
            <input type="checkbox" checked={newRtl} onChange={(e) => setNewRtl(e.target.checked)} className="accent-orange-500" />
            <span>从右向左 (RTL)</span>
          </label>
          <button
            type="button"
            onClick={addCustomLocale}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>添加语言</span>
          </button>
        </div>
      </div>

      {/* Brand & Contact */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-white">品牌与基础信息</h3>
          <label className="block text-xs text-slate-300">
            品牌名
            <input
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            公司法定名称 (Organization Schema)
            <input
              value={settings.legalName}
              onChange={(e) => setSettings({ ...settings, legalName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            规范域名 (Canonical / Sitemap)
            <input
              value={settings.domain}
              onChange={(e) => setSettings({ ...settings, domain: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            SEO Title 后缀
            <input
              value={settings.seo.titleSuffix}
              onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, titleSuffix: e.target.value } })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            品牌描述
            <textarea
              rows={3}
              value={settings.description}
              onChange={(e) => setSettings({ ...settings, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-white">联系方式 & 统计转化参数</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-300">
              联系邮箱
              <input
                value={settings.contact.email}
                onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, email: e.target.value } })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              联系电话
              <input
                value={settings.contact.phone}
                onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, phone: e.target.value } })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              GA4 ID (G-XXXX)
              <input
                value={settings.analytics.ga4Id}
                onChange={(e) => setSettings({ ...settings, analytics: { ...settings.analytics, ga4Id: e.target.value } })}
                placeholder="G-XXXXXXXXXX"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              Google Ads ID (AW-XXXX)
              <input
                value={settings.analytics.googleAdsId}
                onChange={(e) =>
                  setSettings({ ...settings, analytics: { ...settings.analytics, googleAdsId: e.target.value } })
                }
                placeholder="AW-646077271"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              Tawk.to ID
              <input
                value={settings.analytics.tawkToId}
                onChange={(e) =>
                  setSettings({ ...settings, analytics: { ...settings.analytics, tawkToId: e.target.value } })
                }
                placeholder="propertyId/widgetId（留空不加载）"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              询盘转发地址 (Webhook)
              <input
                value={settings.inquiryEndpointUrl}
                onChange={(e) => setSettings({ ...settings, inquiryEndpointUrl: e.target.value })}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
              />
            </label>
          </div>
          <label className="block text-xs text-slate-300">
            官方社媒链接 sameAs（每行 1 个，增强 Google 品牌权威度）
            <textarea
              rows={3}
              value={socialInput}
              onChange={(e) => setSocialInput(e.target.value)}
              placeholder={"https://www.youtube.com/@yourbrand\nhttps://www.linkedin.com/company/yourbrand"}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
            />
          </label>
          <label className="block text-xs text-slate-300">
            品牌保护术语表（逗号分隔）
            <input
              value={glossaryInput}
              onChange={(e) => setGlossaryInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
          </label>
        </div>
      </div>
    </form>
  );
}
