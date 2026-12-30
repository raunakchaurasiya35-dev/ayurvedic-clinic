"use client";
import { useId, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Table2, Undo2, Unlink } from "lucide-react";
import { upload } from "./media";
import { useToast } from "./ui";

export default function RichText({ value, onChange, label }: { value: string; onChange: (h: string) => void; label: string }) {
  const toast = useToast();
  const fileId = useId();
  const [link, setLink] = useState<string | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3, 4] }, codeBlock: false, code: false, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: null, target: null } } }), Image, TableKit.configure({ table: { resizable: false } })],
    content: value,
    editorProps: { attributes: { class: "prose-shop min-h-56 max-w-none px-4 py-3 outline-none", role: "textbox", "aria-label": label, "aria-multiline": "true" } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });
  const on = useEditorState({ editor, selector: ({ editor: e }) => ({ b: !!e?.isActive("bold"), i: !!e?.isActive("italic"), h2: !!e?.isActive("heading", { level: 2 }), h3: !!e?.isActive("heading", { level: 3 }), ul: !!e?.isActive("bulletList"), ol: !!e?.isActive("orderedList"), q: !!e?.isActive("blockquote"), a: !!e?.isActive("link"), t: !!e?.isActive("table") }) });
  if (!editor || !on) return <div className="min-h-72 rounded-md border border-line bg-wash" />;
  const c = () => editor.chain().focus();
  const tools: [string, typeof Bold, () => void, boolean?][] = [
    ["Heading", Heading2, () => c().toggleHeading({ level: 2 }).run(), on.h2], ["Small heading", Heading3, () => c().toggleHeading({ level: 3 }).run(), on.h3],
    ["Bold", Bold, () => c().toggleBold().run(), on.b], ["Italic", Italic, () => c().toggleItalic().run(), on.i],
    ["Bullet list", List, () => c().toggleBulletList().run(), on.ul], ["Numbered list", ListOrdered, () => c().toggleOrderedList().run(), on.ol], ["Quote", Quote, () => c().toggleBlockquote().run(), on.q],
    ["Add link", Link2, () => setLink(editor.getAttributes("link").href ?? ""), on.a], ...(on.a ? [["Remove link", Unlink, () => c().extendMarkRange("link").unsetLink().run()] as [string, typeof Bold, () => void]] : []),
    ["Add photo", ImagePlus, () => document.getElementById(fileId)?.click()], [on.t ? "Delete table" : "Add table", Table2, () => (on.t ? c().deleteTable().run() : c().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()), on.t],
    ["Undo", Undo2, () => c().undo().run()], ["Redo", Redo2, () => c().redo().run()],
  ];
  const saveLink = () => {
    const h = (link ?? "").trim();
    if (h && !/^(\/(?!\/)|https?:\/\/|tel:|mailto:)/i.test(h)) return toast("Start the link with / or https://", false);
    if (h) c().extendMarkRange("link").setLink({ href: h.replace(/^http:/i, "https:") }).run();
    else c().extendMarkRange("link").unsetLink().run();
    setLink(null);
  };
  return (
    <div className="rounded-md border-[1.5px] border-[#cbbdb5] bg-white focus-within:border-maroon">
      <div role="toolbar" aria-label={`${label} formatting`} className="sticky top-0 z-10 flex flex-wrap gap-0.5 rounded-t-md border-b border-line bg-wash p-1.5">
        {tools.map(([n, I, f, a]) => <button key={n} type="button" title={n} aria-label={n} aria-pressed={!!a} onClick={f} className="grid size-9 place-items-center rounded hover:bg-white aria-pressed:bg-maroon aria-pressed:text-white"><I size={18} /></button>)}
        {on.t && <>{([["Add row", () => c().addRowAfter().run()], ["Add column", () => c().addColumnAfter().run()], ["Delete row", () => c().deleteRow().run()], ["Delete column", () => c().deleteColumn().run()]] as [string, () => void][]).map(([n, f]) => <button key={n} type="button" onClick={f} className="rounded px-2 text-sm font-semibold hover:bg-white">{n}</button>)}</>}
        <input id={fileId} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const alt = window.prompt("Describe this photo in a few words:", "") ?? "";
          try { c().setImage({ src: await upload(f), alt }).run(); } catch (x) { toast((x as Error).message, false); }
        }} />
      </div>
      {link !== null && <div className="flex gap-2 border-b border-line p-2"><input autoFocus className="field" value={link} aria-label="Link address" placeholder="/product/triphala-digestive-churna or https://…" onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveLink(); } if (e.key === "Escape") setLink(null); }} /><button type="button" className="btn btn-main" onClick={saveLink}>Save link</button><button type="button" className="btn" onClick={() => setLink(null)}>Cancel</button></div>}
      <EditorContent editor={editor} />
    </div>
  );
}
