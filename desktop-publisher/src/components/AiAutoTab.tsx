import React, { useState } from "react";
import { Bot, Copy, Play, Plus, Trash2 } from "lucide-react";
import type { AiWriterConfig, AutoPublishJob, PublishLog, SiteProfile } from "../types";

type Props = {
  site: SiteProfile | undefined;
  sites: SiteProfile[];
  aiWriter: AiWriterConfig;
  jobs: AutoPublishJob[];
  logs: PublishLog[];
  onSaveAiWriter: (cfg: AiWriterConfig) => void;
  onSaveJobs: (jobs: AutoPublishJob[]) => void;
  onRunJobNow: (job: AutoPublishJob) => Promise<void>;
  onNotify: (msg: string, ok?: boolean) => void;
};

export function AiAutoTab({
  site,
  sites,
  aiWriter,
  jobs,
  logs,
  onSaveAiWriter,
  onSaveJobs,
  onRunJobNow,
  onNotify,
}: Props) {
  const [form, setForm] = useState<AiWriterConfig>(aiWriter);
  const [jobName, setJobName] = useState("");
  const [intervalMinutes, setIntervalMinutes] = useState(1440);
  const [category, setCategory] = useState("Engineering");
  const [publishStatus, setPublishStatus] = useState<"draft" | "published">("published");
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [topicsText, setTopicsText] = useState("");
  const [runningId, setRunningId] = useState<string | null>(null);

  function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    onSaveAiWriter(form);
    onNotify("AI / FastGPT 角色与知识库配置已保存");
  }

  function addJob(e: React.FormEvent) {
    e.preventDefault();
    if (!site) {
      onNotify("请先选择一个目标站点", false);
      return;
    }
    const topics = topicsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!jobName.trim() || topics.length === 0) {
      onNotify("请填写任务名称并至少输入 1 个关键词主题", false);
      return;
    }
    const next: AutoPublishJob = {
      id: `job-${Date.now()}`,
      siteId: site.id,
      name: jobName.trim(),
      enabled: true,
      intervalMinutes: Math.max(5, Number(intervalMinutes) || 1440),
      publishStatus,
      category: category.trim() || "Engineering",
      autoTranslate,
      topics,
    };
    onSaveJobs([next, ...jobs]);
    setJobName("");
    setTopicsText("");
    onNotify(`已创建定时任务「${next.name}」`);
  }

  const fastGptCurlSample = site
    ? JSON.stringify(
        {
          url: `${site.domain.replace(/\/$/, "")}/api/cms/articles`,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${site.apiKey}`,
          },
          body: {
            title: "{{title}}",
            content: "{{fastgpt_markdown_output}}",
            category: "Engineering",
            tags: ["induction-heating", "guide"],
            status: "published",
            locale: "en",
          },
        },
        null,
        2
      )
    : "";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">AI 写作 & FastGPT 定时自动发布中心</h2>
        <p className="mt-1 text-sm text-slate-400">
          配置 FastGPT 应用接口 / 知识库地址与 AI 角色设定，支持客户端定时自动发文，也支持直接在 FastGPT 云端工作流回调站点 API。
        </p>
      </div>

      {/* AI & FastGPT Config */}
      <form onSubmit={saveConfig} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-orange-400">
          <Bot className="h-4 w-4" />
          <span>AI 模型 / FastGPT 知识库配置</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-300">
            接入类型
            <select
              value={form.providerType}
              onChange={(e) => setForm({ ...form, providerType: e.target.value as AiWriterConfig["providerType"] })}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="fastgpt">FastGPT 知识库应用 API</option>
              <option value="openai-compatible">通用 OpenAI 兼容 API (Gemini/DeepSeek/OpenAI)</option>
            </select>
          </label>
          <label className="text-xs text-slate-300">
            API Endpoint 地址
            <input
              value={form.apiUrl}
              onChange={(e) => setForm({ ...form, apiUrl: e.target.value })}
              placeholder="https://api.fastgpt.in/api/v1/chat/completions"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs text-slate-300">
            API Key / FastGPT App Key
            <input
              type="password"
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder="fastgpt-xxxx 或 sk-xxxx"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs text-slate-300">
            模型名称 (Model)
            <input
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="gpt-4o-mini / deepseek-chat / gemini-2.5-flash"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs text-slate-300 md:col-span-2">
            知识库参考地址 / 资料链接（可选，写入提示词上下文）
            <input
              value={form.knowledgeBaseUrl}
              onChange={(e) => setForm({ ...form, knowledgeBaseUrl: e.target.value })}
              placeholder="例如：https://fastgpt.your-domain.com/dataset/xxx 或产品手册地址"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
        </div>

        <label className="block text-xs text-slate-300">
          AI 角色设定 & SEO 写作规范 (System Prompt)
          <textarea
            rows={4}
            value={form.rolePrompt}
            onChange={(e) => setForm({ ...form, rolePrompt: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs leading-6 text-white"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400"
        >
          保存 AI 与知识库配置
        </button>
      </form>

      {/* Scheduled Jobs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={addJob} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-white">新建定时自动发布任务（目标站：{site?.name || "未选"}）</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-300">
              任务名称
              <input
                value={jobName}
                onChange={(e) => setJobName(e.target.value)}
                placeholder="例如：每日感应加热技术文章"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              执行周期（分钟，1440 = 每天一次）
              <input
                type="number"
                min={5}
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              文章分类
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="text-xs text-slate-300">
              生成后动作
              <select
                value={publishStatus}
                onChange={(e) => setPublishStatus(e.target.value as "draft" | "published")}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="published">直接发布上线</option>
                <option value="draft">存为草稿（人工审核后发布）</option>
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoTranslate}
              onChange={(e) => setAutoTranslate(e.target.checked)}
              className="accent-orange-500"
            />
            <span>自动调用翻译 AI 翻译到该站已启用的全部语种</span>
          </label>

          <label className="block text-xs text-slate-300">
            选题 / 关键词队列（每行 1 个，每次定时消费 1 条）
            <textarea
              rows={5}
              value={topicsText}
              onChange={(e) => setTopicsText(e.target.value)}
              placeholder={"Induction hardening frequency selection for steel shafts\nBillet forging power calculation guide\nCopper tube induction brazing best practices"}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-white"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400"
          >
            <Plus className="h-4 w-4" />
            <span>添加定时任务</span>
          </button>
        </form>

        {/* FastGPT Cloud HTTP Node Template */}
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">FastGPT 云端 HTTP 节点直推模板</h3>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(fastGptCurlSample);
                onNotify("已复制 FastGPT HTTP 节点配置");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>复制</span>
            </button>
          </div>
          <p className="text-xs leading-5 text-slate-400">
            即使关闭 Windows 电脑，也可在 FastGPT 工作流的「HTTP 请求」节点直接配置以下参数，定时自动推送到目标站点（自动把 Markdown 转 HTML 并刷新 Sitemap）：
          </p>
          <pre className="max-h-72 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] leading-5 text-emerald-300">
            {fastGptCurlSample || "请先选择一个站点"}
          </pre>
        </div>
      </div>

      {/* Job List */}
      {jobs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">已配置的定时任务 ({jobs.length})</h3>
          {jobs.map((job) => {
            const targetSite = sites.find((s) => s.id === job.siteId);
            return (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{job.name}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      {targetSite?.name || job.siteId}
                    </span>
                    <span className="text-xs text-slate-400">
                      每 {job.intervalMinutes} 分钟 · 剩余选题 {job.topics.length} 条
                    </span>
                  </div>
                  {job.lastResult && (
                    <p className="mt-1 text-xs text-slate-400">
                      上次运行 ({job.lastRunAt}): {job.lastResult}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveJobs(jobs.map((j) => (j.id === job.id ? { ...j, enabled: !j.enabled } : j)))
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      job.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {job.enabled ? "已启用" : "已暂停"}
                  </button>
                  <button
                    type="button"
                    disabled={runningId === job.id}
                    onClick={async () => {
                      setRunningId(job.id);
                      try {
                        await onRunJobNow(job);
                      } finally {
                        setRunningId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{runningId === job.id ? "执行中..." : "立即运行 1 条"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveJobs(jobs.filter((j) => j.id !== job.id))}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">最近执行日志</h3>
          <div className="mt-3 max-h-48 space-y-1.5 overflow-auto font-mono text-xs">
            {logs.slice(0, 20).map((log) => (
              <div key={log.id} className="flex gap-2">
                <span className="text-slate-500">[{log.time}]</span>
                <span className={log.success ? "text-emerald-400" : "text-red-400"}>
                  {log.siteName} · {log.action}
                </span>
                <span className="text-slate-300">{log.detail}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
