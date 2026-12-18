import React, { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Code,
  Code2,
  DownloadCloud,
  Heading2,
  Heading3,
  ImagePlus,
  Images,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo,
  Undo,
} from "lucide-react";

type RichEditorProps = {
  value: string;
  onChange: (html: string) => void;
  articleTitle?: string;
  siteDomain?: string;
  onUploadImage?: (file: File, seoName?: string) => Promise<string>;
  onLocalizeExternalImage?: (url: string, seoName?: string) => Promise<string>;
  onNotify?: (msg: string, ok?: boolean) => void;
};

function toSeoSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9\s-]+/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 56) || "article-image"
  );
}

type DocImg = { src: string; alt: string; index: number; isExternal: boolean };

function extractImages(html: string, siteDomain?: string): DocImg[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "", "text/html");
  const imgs = Array.from(doc.querySelectorAll("img"));
  const ownHost = (() => {
    try {
      return siteDomain ? new URL(siteDomain).hostname : "";
    } catch {
      return "";
    }
  })();

  return imgs.map((el, index) => {
    const src = el.getAttribute("src") || "";
    const alt = el.getAttribute("alt") || "";
    let isExternal = false;
    if (/^https?:\/\//i.test(src)) {
      try {
        const host = new URL(src).hostname;
        isExternal = Boolean(ownHost && host !== ownHost);
      } catch {
        isExternal = false;
      }
    }
    return { src, alt, index, isExternal };
  });
}

export function RichEditor({
  value,
  onChange,
  articleTitle = "",
  siteDomain = "",
  onUploadImage,
  onLocalizeExternalImage,
  onNotify,
}: RichEditorProps) {
  const [sourceMode, setSourceMode] = useState(false);
  const [showImgManager, setShowImgManager] = useState(false);
  const [busyMsg, setBusyMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const propsRef = useRef({ articleTitle, siteDomain, onUploadImage, onLocalizeExternalImage, onNotify });
  propsRef.current = { articleTitle, siteDomain, onUploadImage, onLocalizeExternalImage, onNotify };

  async function localizeHtmlImages(currentHtml: string, silentIfNone = false) {
    const { onLocalizeExternalImage: localizeFn, articleTitle: title, siteDomain: domain, onNotify: notify } =
      propsRef.current;
    if (!localizeFn) return;

    const parser = new DOMParser();
    const doc = parser.parseFromString(currentHtml || "", "text/html");
    const imgs = Array.from(doc.querySelectorAll("img"));
    const ownHost = (() => {
      try {
        return domain ? new URL(domain).hostname : "";
      } catch {
        return "";
      }
    })();

    const targets = imgs.filter((img) => {
      const src = img.getAttribute("src") || "";
      if (!/^https?:\/\//i.test(src)) return false;
      try {
        return !ownHost || new URL(src).hostname !== ownHost;
      } catch {
        return false;
      }
    });

    if (targets.length === 0) {
      if (!silentIfNone) notify?.("当前正文没有需要本地化的外链图片。");
      return;
    }

    setBusyMsg(`正在自动本地化 ${targets.length} 张外链图片...`);
    let success = 0;
    const baseSlug = toSeoSlug(title);

    for (let i = 0; i < targets.length; i++) {
      const img = targets[i];
      const oldSrc = img.getAttribute("src") || "";
      const existingAlt = (img.getAttribute("alt") || "").trim();
      const seoName = toSeoSlug(existingAlt || `${baseSlug}-${i + 1}`);
      try {
        const newUrl = await localizeFn(oldSrc, seoName);
        img.setAttribute("src", newUrl);
        if (!existingAlt && title) {
          img.setAttribute("alt", `${title} - ${i + 1}`);
        }
        success++;
      } catch {
        // Keep original URL if remote image failed
      }
    }

    const updatedHtml = doc.body.innerHTML;
    setBusyMsg("");
    if (success > 0) {
      onChange(updatedHtml);
      notify?.(`已自动本地化 ${success}/${targets.length} 张外链图片并生成 SEO 文件名与 Alt！`);
    } else {
      notify?.("外链图片本地化失败，请检查网络连接或目标防盗链限制。", false);
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: "在这里输入或直接粘贴文章内容（支持 Ctrl+V 粘贴截图自动上传、粘贴网页文章自动本地化外链图）...",
      }),
    ],
    content: value,
    editorProps: {
      handlePaste: (_view, event) => {
        const items = Array.from(event.clipboardData?.items || []);
        const imageItem = items.find((item) => item.type.startsWith("image/"));

        // Case 1: Pasting a screenshot / local clipboard image -> upload with SEO filename & alt
        if (imageItem && propsRef.current.onUploadImage) {
          const file = imageItem.getAsFile();
          if (file) {
            event.preventDefault();
            const title = propsRef.current.articleTitle || "article";
            const seoName = toSeoSlug(`${title}-img`);
            setBusyMsg("正在上传剪贴板图片...");
            void propsRef.current
              .onUploadImage(file, seoName)
              .then((url) => {
                editor?.chain().focus().setImage({ src: url, alt: title || seoName }).run();
                propsRef.current.onNotify?.(`粘贴图片已上传到 /images/uploads/ (${seoName})`);
              })
              .catch((err) => {
                propsRef.current.onNotify?.(`粘贴上传失败: ${err instanceof Error ? err.message : String(err)}`, false);
              })
              .finally(() => setBusyMsg(""));
            return true;
          }
        }

        // Case 2: Pasting HTML containing external <img> -> let TipTap paste, then auto-localize
        const pastedHtml = event.clipboardData?.getData("text/html") || "";
        if (/<img\b[^>]+src=["']https?:\/\//i.test(pastedHtml) && propsRef.current.onLocalizeExternalImage) {
          setTimeout(() => {
            if (editor) {
              void localizeHtmlImages(editor.getHTML(), true);
            }
          }, 250);
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onUploadImage || !editor) return;

    const defaultAlt = articleTitle ? `${articleTitle}` : file.name.replace(/\.[^.]+$/, "");
    const altInput = window.prompt("请输入图片 Alt 描述（利于 Google 图片 SEO，直接回车使用默认值）：", defaultAlt);
    if (altInput === null) {
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    const defaultSeoName = toSeoSlug(altInput || articleTitle || file.name);
    const seoNameInput = window.prompt(
      "请输入图片 SEO 英文文件名（不含后缀，如 sf6-leak-detector-guide）：",
      defaultSeoName
    );
    const finalSeoName = toSeoSlug(seoNameInput || defaultSeoName);

    setBusyMsg("图片上传中...");
    try {
      const url = await onUploadImage(file, finalSeoName);
      editor.chain().focus().setImage({ src: url, alt: altInput || defaultAlt }).run();
      onNotify?.(`图片已上传：${url}`);
    } catch (err) {
      onNotify?.(`图片上传失败: ${err instanceof Error ? err.message : String(err)}`, false);
    } finally {
      setBusyMsg("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function updateImageAlt(imgIndex: number, newAlt: string) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(value || "", "text/html");
    const imgs = Array.from(doc.querySelectorAll("img"));
    if (imgs[imgIndex]) {
      imgs[imgIndex].setAttribute("alt", newAlt);
      onChange(doc.body.innerHTML);
    }
  }

  function autoFillAllMissingAlts() {
    const parser = new DOMParser();
    const doc = parser.parseFromString(value || "", "text/html");
    const imgs = Array.from(doc.querySelectorAll("img"));
    let count = 0;
    imgs.forEach((img, idx) => {
      if (!(img.getAttribute("alt") || "").trim()) {
        img.setAttribute("alt", `${articleTitle || "Technical illustration"} - ${idx + 1}`);
        count++;
      }
    });
    if (count > 0) {
      onChange(doc.body.innerHTML);
      onNotify?.(`已为 ${count} 张图片自动补齐 SEO Alt 属性`);
    } else {
      onNotify?.("所有图片均已填写 Alt 属性");
    }
  }

  function insertLink() {
    if (!editor) return;
    const url = window.prompt("输入链接 URL（例如 https://... 或 /products）：");
    if (!url) return;
    editor.chain().focus().setLink({ href: url }).run();
  }

  const docImages = extractImages(value, siteDomain);
  const externalCount = docImages.filter((i) => i.isExternal).length;

  const btn = (active: boolean) =>
    `rounded p-1.5 transition ${
      active ? "bg-orange-500 text-slate-950" : "text-slate-600 hover:bg-slate-200 hover:text-slate-950"
    }`;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-2">
        {!sourceMode && editor && (
          <>
            <button type="button" title="H2 标题" className={btn(editor.isActive("heading", { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
              <Heading2 className="h-4 w-4" />
            </button>
            <button type="button" title="H3 标题" className={btn(editor.isActive("heading", { level: 3 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
              <Heading3 className="h-4 w-4" />
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="加粗" className={btn(editor.isActive("bold"))} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold className="h-4 w-4" />
            </button>
            <button type="button" title="斜体" className={btn(editor.isActive("italic"))} onClick={() => editor.chain().focus().toggleItalic().run()}>
              <Italic className="h-4 w-4" />
            </button>
            <button type="button" title="行内代码" className={btn(editor.isActive("code"))} onClick={() => editor.chain().focus().toggleCode().run()}>
              <Code className="h-4 w-4" />
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="无序列表" className={btn(editor.isActive("bulletList"))} onClick={() => editor.chain().focus().toggleBulletList().run()}>
              <List className="h-4 w-4" />
            </button>
            <button type="button" title="有序列表" className={btn(editor.isActive("orderedList"))} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
              <ListOrdered className="h-4 w-4" />
            </button>
            <button type="button" title="引用" className={btn(editor.isActive("blockquote"))} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
              <Quote className="h-4 w-4" />
            </button>
            <button type="button" title="插入链接" className={btn(editor.isActive("link"))} onClick={insertLink}>
              <Link2 className="h-4 w-4" />
            </button>
            {onUploadImage && (
              <>
                <button
                  type="button"
                  title="上传并插入图片（支持自定义 SEO 文件名与 Alt）"
                  disabled={Boolean(busyMsg)}
                  className={btn(false)}
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus className="h-4 w-4" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
              </>
            )}
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button type="button" title="撤销" className={btn(false)} onClick={() => editor.chain().focus().undo().run()}>
              <Undo className="h-4 w-4" />
            </button>
            <button type="button" title="重做" className={btn(false)} onClick={() => editor.chain().focus().redo().run()}>
              <Redo className="h-4 w-4" />
            </button>
          </>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {busyMsg && <span className="text-xs font-medium text-orange-600">{busyMsg}</span>}
          {onLocalizeExternalImage && (
            <button
              type="button"
              disabled={Boolean(busyMsg)}
              onClick={() => void localizeHtmlImages(value, false)}
              className="inline-flex items-center gap-1 rounded border border-cyan-300 bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-800 hover:bg-cyan-100 disabled:opacity-50"
            >
              <DownloadCloud className="h-3.5 w-3.5" />
              <span>外链图本地化{externalCount > 0 ? ` (${externalCount})` : ""}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowImgManager((p) => !p)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium ${
              showImgManager
                ? "border-orange-400 bg-orange-100 text-orange-800"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Images className="h-3.5 w-3.5" />
            <span>图片 Alt 管理 ({docImages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceMode((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{sourceMode ? "切回富文本" : "HTML 源码"}</span>
          </button>
        </div>
      </div>

      {/* Image Alt & SEO Manager Drawer */}
      {showImgManager && (
        <div className="border-b border-slate-200 bg-amber-50/60 p-3 text-slate-800">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold">正文图片 SEO Alt 管理（共 {docImages.length} 张）</span>
            <button
              type="button"
              onClick={autoFillAllMissingAlts}
              className="rounded bg-orange-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-orange-400"
            >
              一键补齐空白 Alt
            </button>
          </div>
          {docImages.length === 0 ? (
            <p className="text-xs text-slate-500">正文中暂无图片。</p>
          ) : (
            <div className="max-h-52 space-y-2 overflow-auto">
              {docImages.map((img) => (
                <div key={`${img.index}-${img.src}`} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2">
                  <img src={img.src} alt={img.alt} className="h-11 w-16 shrink-0 rounded object-cover" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="truncate font-mono text-[10px] text-slate-500">
                      {img.isExternal ? "🌐 外链: " : "✅ 本地: "}
                      {img.src}
                    </div>
                    <input
                      value={img.alt}
                      onChange={(e) => updateImageAlt(img.index, e.target.value)}
                      placeholder="填写这张图片的 SEO Alt 描述..."
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs text-slate-900 outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sourceMode ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={18}
          className="w-full p-4 font-mono text-xs leading-6 text-slate-900 outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
