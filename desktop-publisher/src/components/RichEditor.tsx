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
  Heading2,
  Heading3,
  ImagePlus,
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
  onUploadImage?: (file: File) => Promise<string>;
};

export function RichEditor({ value, onChange, onUploadImage }: RichEditorProps) {
  const [sourceMode, setSourceMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "在这里输入文章正文（支持标题、列表、引用、图片上传）..." }),
    ],
    content: value,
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
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch (err) {
      alert(`图片上传失败: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function insertLink() {
    if (!editor) return;
    const url = window.prompt("输入链接 URL（例如 https://... 或 /products）：");
    if (!url) return;
    editor.chain().focus().setLink({ href: url }).run();
  }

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
                  title="上传并插入图片"
                  disabled={uploading}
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

        <div className="ml-auto flex items-center gap-2">
          {uploading && <span className="text-xs text-orange-600">图片上传中...</span>}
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
