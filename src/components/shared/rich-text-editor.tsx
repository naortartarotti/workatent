"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Redo2, Undo2, Unlink } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CharCount } from "@/components/shared/char-count";

/** http(s) only; a bare domain ("acme.com/jobs") gets https:// in front. Returns null when invalid. */
export function normalizeLinkUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Content typography (mirrors MarkdownText) and the empty-state placeholder. */
const EDITABLE_CLASS = [
  "min-h-40 px-3 py-2 leading-relaxed break-words outline-none",
  "[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0",
  "[&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h2:first-child]:mt-0",
  "[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_h3:first-child]:mt-0",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1 [&_li>p]:my-0 [&_li]:marker:text-muted-foreground",
  "[&_strong]:font-semibold [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4",
  "[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-field-placeholder [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
].join(" ");

/**
 * WYSIWYG editor that stores Markdown. A hidden input named `name` carries the Markdown so plain
 * FormData submits keep working. Allowed: paragraphs, h2/h3, bold, italic, bullet/numbered lists,
 * links (http/https) and line breaks. `defaultValue` is read once (remount with a `key` to reset).
 * Untouched content is submitted exactly as received (no round-trip reformatting).
 */
export function RichTextEditor({
  name,
  id,
  defaultValue = "",
  placeholder,
  maxLength,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: {
  name: string;
  id?: string;
  defaultValue?: string;
  placeholder?: string;
  maxLength?: number;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);

  const attributes = (): Record<string, string> => {
    const a: Record<string, string> = {
      role: "textbox",
      "aria-multiline": "true",
      class: EDITABLE_CLASS,
    };
    if (id) a.id = id;
    if (ariaLabel) a["aria-label"] = ariaLabel;
    if (describedBy) a["aria-describedby"] = describedBy;
    if (invalid) a["aria-invalid"] = "true";
    return a;
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https"],
          isAllowedUri: (url) => normalizeLinkUrl(url) !== null,
          HTMLAttributes: { target: "_blank", rel: "noopener noreferrer nofollow" },
        },
      }),
      Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: defaultValue,
    contentType: "markdown",
    editorProps: { attributes: attributes() },
    onUpdate: ({ editor: e }) => setValue(e.isEmpty ? "" : e.getMarkdown()),
  });

  // Keep aria attributes in sync (e.g. an error appears after submit).
  useEffect(() => {
    editor?.setOptions({ editorProps: { attributes: attributes() } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, id, ariaLabel, describedBy, invalid]);

  return (
    <div className="grid gap-1.5">
      <div
        data-invalid={invalid ? "" : undefined}
        className="w-full overflow-hidden rounded-xl border border-field-border bg-field text-base shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 data-invalid:border-destructive data-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
      >
        <Toolbar editor={editor} />
        <EditorContent editor={editor} className="min-h-40" />
      </div>
      <input type="hidden" name={name} value={value} />
      {maxLength ? <CharCount count={value.length} max={maxLength} /> : null}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const t = useT("common");
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            link: e.isActive("link"),
            href: (e.getAttributes("link").href as string | undefined) ?? "",
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });
  const disabled = !editor || !state;

  return (
    <div role="toolbar" aria-label={t("richText.toolbar")} className="flex flex-wrap items-center gap-0.5 border-b border-field-border px-1.5 py-1">
      <ToolButton label={t("richText.bold")} pressed={state?.bold} disabled={disabled} onClick={() => editor?.chain().focus().toggleBold().run()}>
        <Bold />
      </ToolButton>
      <ToolButton label={t("richText.italic")} pressed={state?.italic} disabled={disabled} onClick={() => editor?.chain().focus().toggleItalic().run()}>
        <Italic />
      </ToolButton>
      <Separator />
      <ToolButton label={t("richText.heading2")} pressed={state?.h2} disabled={disabled} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
        <Heading2 />
      </ToolButton>
      <ToolButton label={t("richText.heading3")} pressed={state?.h3} disabled={disabled} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
        <Heading3 />
      </ToolButton>
      <Separator />
      <ToolButton label={t("richText.bulletList")} pressed={state?.bullet} disabled={disabled} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
        <List />
      </ToolButton>
      <ToolButton label={t("richText.orderedList")} pressed={state?.ordered} disabled={disabled} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
        <ListOrdered />
      </ToolButton>
      <Separator />
      <LinkControl editor={editor} active={!!state?.link} href={state?.href ?? ""} disabled={disabled} />
      <div className="ms-auto flex items-center gap-0.5">
        <ToolButton label={t("richText.undo")} disabled={disabled || !state?.canUndo} onClick={() => editor?.chain().focus().undo().run()}>
          <Undo2 />
        </ToolButton>
        <ToolButton label={t("richText.redo")} disabled={disabled || !state?.canRedo} onClick={() => editor?.chain().focus().redo().run()}>
          <Redo2 />
        </ToolButton>
      </div>
    </div>
  );
}

function Separator() {
  return <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />;
}

function ToolButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed === undefined ? undefined : pressed}
      disabled={disabled}
      // Keep the editor selection when clicking with the mouse.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4",
        pressed && "bg-accent text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function LinkControl({ editor, active, href, disabled }: { editor: Editor | null; active: boolean; href: string; disabled: boolean }) {
  const t = useT("common");
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);

  const openPopover = () => {
    setUrl(href);
    setError(false);
    setOpen(true);
  };

  const apply = () => {
    if (!editor) return;
    const normalized = normalizeLinkUrl(url);
    if (!normalized) {
      setError(true);
      return;
    }
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !active) {
      // Nothing selected: insert the URL itself as the link text.
      chain.insertContent({ type: "text", text: normalized, marks: [{ type: "link", attrs: { href: normalized } }] }).run();
    } else {
      chain.setLink({ href: normalized }).run();
    }
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // No nested <form>: the editor lives inside the job form.
    if (e.key === "Enter") {
      e.preventDefault();
      apply();
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <span className="inline-flex">
            <ToolButton label={t("richText.link")} pressed={active} disabled={disabled} onClick={openPopover}>
              <Link2 />
            </ToolButton>
          </span>
        </PopoverAnchor>
        <PopoverContent align="start" className="grid w-80 gap-2 rounded-xl p-3" onCloseAutoFocus={(e) => { e.preventDefault(); editor?.commands.focus(); }}>
          <label htmlFor="rich-text-link-url" className="text-sm font-medium">
            {t("richText.linkUrl")}
          </label>
          <Input
            id="rich-text-link-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(false);
            }}
            onKeyDown={onKeyDown}
            aria-invalid={error || undefined}
            aria-describedby={error ? "rich-text-link-error" : undefined}
          />
          {error ? (
            <p id="rich-text-link-error" role="alert" className="text-xs font-medium text-danger">
              {t("richText.linkInvalid")}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="button" size="sm" onClick={apply}>
              {t("richText.linkApply")}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {active ? (
        <ToolButton label={t("richText.unlink")} disabled={disabled} onClick={() => editor?.chain().focus().extendMarkRange("link").unsetLink().run()}>
          <Unlink />
        </ToolButton>
      ) : null}
    </>
  );
}
