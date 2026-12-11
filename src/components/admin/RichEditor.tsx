import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { MediaPicker } from "@/components/admin/MediaPicker";

const tool = "border border-border bg-background px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-40";
const on = "border-brand-blue bg-brand-blue/10 text-brand-blue";

/** Article editor: headings, lists, links, images and tables. */
export function RichEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: false } }), Image, TableKit.configure({ table: { resizable: false } })],
    content: html,
    editorProps: { attributes: { class: "cms-html min-h-72 px-4 py-3 outline-hidden", role: "textbox", "aria-label": "Article content", "aria-multiline": "true" } },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });
  if (!editor) return <div className="min-h-72 border border-input bg-background" />;
  const chain = () => editor.chain().focus();
  function link() {
    const current = (editor?.getAttributes("link")["href"] as string | undefined) ?? "";
    const href = window.prompt("Link address (for example /products/pass-box or https://…). Leave empty to remove the link.", current);
    if (href === null) return;
    if (!href.trim()) return void chain().unsetLink().run();
    chain().extendMarkRange("link").setLink({ href: href.trim() }).run();
  }
  return (
    <div className="border border-input bg-background">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/50 p-2">
        <button type="button" className={`${tool} ${editor.isActive("heading", { level: 2 }) ? on : ""}`} onClick={() => chain().toggleHeading({ level: 2 }).run()}>Heading</button>
        <button type="button" className={`${tool} ${editor.isActive("heading", { level: 3 }) ? on : ""}`} onClick={() => chain().toggleHeading({ level: 3 }).run()}>Sub-heading</button>
        <button type="button" className={`${tool} ${editor.isActive("bold") ? on : ""}`} onClick={() => chain().toggleBold().run()}>Bold</button>
        <button type="button" className={`${tool} ${editor.isActive("italic") ? on : ""}`} onClick={() => chain().toggleItalic().run()}>Italic</button>
        <button type="button" className={`${tool} ${editor.isActive("bulletList") ? on : ""}`} onClick={() => chain().toggleBulletList().run()}>Bullet list</button>
        <button type="button" className={`${tool} ${editor.isActive("orderedList") ? on : ""}`} onClick={() => chain().toggleOrderedList().run()}>Numbered list</button>
        <button type="button" className={`${tool} ${editor.isActive("link") ? on : ""}`} onClick={link}>Link</button>
        <MediaPicker label="Image" onPick={(media) => chain().setImage({ src: media.preview ?? media.url, alt: media.alt }).run()} />
        <button type="button" className={tool} onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Table</button>
        {editor.isActive("table") ? <>
          <button type="button" className={tool} onClick={() => chain().addRowAfter().run()}>+ Row</button>
          <button type="button" className={tool} onClick={() => chain().addColumnAfter().run()}>+ Column</button>
          <button type="button" className={tool} onClick={() => chain().deleteRow().run()}>− Row</button>
          <button type="button" className={tool} onClick={() => chain().deleteColumn().run()}>− Column</button>
          <button type="button" className={tool} onClick={() => chain().deleteTable().run()}>Remove table</button>
        </> : null}
        <button type="button" className={tool} disabled={!editor.can().undo()} onClick={() => chain().undo().run()}>Undo</button>
        <button type="button" className={tool} disabled={!editor.can().redo()} onClick={() => chain().redo().run()}>Redo</button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
