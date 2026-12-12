import { useEffect, useState, type ReactNode } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Extension, Node, mergeAttributes } from "@tiptap/core";
import DOMPurify from "dompurify";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading2,
  Heading3,
  Heading4,
  Quote,
  List,
  ListOrdered,
  Link as LinkIcon,
  ImagePlus,
  Minus,
  Undo,
  Redo,
  AlignLeft,
  AlignRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichContent } from "@/components/site/rich-content";
import { readingMinutes, countWords, plainText } from "@/lib/domain/richtext";
import { sanitizeCustomHtml } from "@/lib/domain/custom-html";
import type { RichDoc, RichNode, Locale } from "@/lib/domain/types";

const Direction = Extension.create({
  name: "direction",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "blockquote"],
        attributes: {
          dir: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("dir"),
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs["dir"] ? { dir: attrs["dir"] } : {},
          },
        },
      },
    ];
  },
});

const ArticleAttributes = Extension.create({
  name: "articleAttributes",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph"],
        attributes: {
          variant: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("data-variant"),
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs["variant"]
                ? { "data-variant": attrs["variant"], class: `ap-${attrs["variant"]}` }
                : {},
          },
        },
      },
      {
        types: ["blockquote"],
        attributes: {
          citation: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              element.getAttribute("data-citation") ||
              element.querySelector("cite")?.textContent ||
              null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs["citation"] ? { "data-citation": attrs["citation"] } : {},
          },
        },
      },
      {
        types: ["bulletList", "orderedList"],
        attributes: {
          variant: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("data-variant"),
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs["variant"] ? { "data-variant": attrs["variant"], class: "ap-source-list" } : {},
          },
        },
      },
    ];
  },
});

const ArticleLayoutNode = Node.create({
  name: "articleLayout",
  group: "block",
  atom: true,
  selectable: false,
  draggable: false,
  addAttributes() {
    return {
      layout: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const raw = element.getAttribute("data-layout");
          if (!raw) return null;
          try {
            return JSON.parse(raw) as unknown;
          } catch {
            return null;
          }
        },
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs["layout"] ? { "data-layout": JSON.stringify(attrs["layout"]) } : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-node="articleLayout"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-node": "articleLayout",
        class: "ap-layout-node",
        contenteditable: "false",
      }),
      "قالب عرض المقال · Article template",
    ];
  },
});

type AttrSpec = Record<
  string,
  {
    default: unknown;
    parseHTML?: (element: HTMLElement) => unknown;
    renderHTML?: (attrs: Record<string, unknown>) => Record<string, unknown>;
  }
>;

const textAttr = (name: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => element.getAttribute(`data-${name}`),
  renderHTML: (attrs: Record<string, unknown>) =>
    attrs[name] ? { [`data-${name}`]: attrs[name] } : {},
});

function blockNode(
  name: string,
  content: string,
  className: string | ((attrs: Record<string, unknown>) => string),
  options: { group?: string; attrs?: AttrSpec } = {},
) {
  return Node.create({
    name,
    ...(options.group ? { group: options.group } : {}),
    content,
    defining: true,
    addAttributes() {
      return options.attrs ?? {};
    },
    parseHTML() {
      return [{ tag: `[data-node="${name}"]` }];
    },
    renderHTML({ node, HTMLAttributes }) {
      const resolvedClass =
        typeof className === "function"
          ? className(node.attrs as Record<string, unknown>)
          : className;
      return [
        "div",
        mergeAttributes(HTMLAttributes, { "data-node": name, class: resolvedClass }),
        0,
      ];
    },
  });
}

const AporiaCallout = blockNode(
  "aporiaCallout",
  "block+",
  (attrs) => `ap-callout ap-callout-${String(attrs["kind"] || "callout")}`,
  { group: "block", attrs: { kind: textAttr("kind") } },
);
const AporiaTimeline = blockNode("aporiaTimeline", "aporiaTimelineItem+", "ap-timeline", {
  group: "block",
});
const AporiaTimelineItem = blockNode("aporiaTimelineItem", "block+", "ap-timeline-item");
const AporiaTwo = blockNode("aporiaTwo", "aporiaPanel+", "ap-two", { group: "block" });
const AporiaComparison = blockNode("aporiaComparison", "aporiaPanel+", "ap-comparison", {
  group: "block",
});
const AporiaPanel = blockNode("aporiaPanel", "block+", "ap-panel");
const AporiaEvidenceGrid = blockNode(
  "aporiaEvidenceGrid",
  "aporiaEvidenceCard+",
  "ap-evidence-grid",
  { group: "block" },
);
const AporiaEvidenceCard = blockNode("aporiaEvidenceCard", "block+", "ap-evidence-card");
const AporiaGlossary = blockNode("aporiaGlossary", "aporiaGlossaryItem+", "ap-glossary", {
  group: "block",
});
const AporiaGlossaryItem = blockNode("aporiaGlossaryItem", "paragraph block*", "ap-glossary-item");
const AporiaBookGallery = blockNode("aporiaBookGallery", "aporiaBookCard*", "ap-book-gallery", {
  group: "block",
  attrs: {
    eyebrow: textAttr("eyebrow"),
    title: textAttr("title"),
    intro: textAttr("intro"),
    note: textAttr("note"),
  },
});
const AporiaTable = blockNode("aporiaTable", "aporiaTableRow+", "ap-tablewrap ap-editor-table", {
  group: "block",
});
const AporiaTableRow = blockNode("aporiaTableRow", "aporiaTableCell+", "ap-editor-table-row");
const AporiaTableCell = blockNode("aporiaTableCell", "block*", "ap-editor-table-cell", {
  attrs: {
    header: {
      default: false,
      parseHTML: (element: HTMLElement) => element.getAttribute("data-header") === "true",
      renderHTML: (attrs: Record<string, unknown>) =>
        attrs["header"] ? { "data-header": "true" } : {},
    },
  },
});

const AporiaBookCard = Node.create({
  name: "aporiaBookCard",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      href: textAttr("href"),
      src: textAttr("src"),
      alt: textAttr("alt"),
      title: textAttr("title"),
      author: textAttr("author"),
      note: textAttr("note"),
    };
  },
  parseHTML() {
    return [{ tag: '[data-node="aporiaBookCard"]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const attrs = node.attrs as Record<string, unknown>;
    const children: unknown[] = [];
    if (attrs["src"]) children.push(["img", { src: attrs["src"], alt: attrs["alt"] || "" }]);
    children.push([
      "span",
      { class: "ap-book-meta" },
      ["strong", {}, String(attrs["title"] || "Book")],
      ["span", {}, String(attrs["author"] || "")],
      ["small", {}, String(attrs["note"] || "")],
    ]);
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-node": "aporiaBookCard", class: "ap-book-card" }),
      ...children,
    ] as never;
  },
});

const ArticleImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      source: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-source"),
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs["source"] ? { "data-source": attrs["source"] } : {},
      },
      caption: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-caption") ||
          element.querySelector?.("figcaption")?.textContent ||
          null,
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs["caption"] ? { "data-caption": attrs["caption"] } : {},
      },
    };
  },
  parseHTML() {
    return [
      { tag: "img[src]" },
      {
        tag: "figure",
        getAttrs: (element: HTMLElement) => {
          const img = element.querySelector("img");
          if (!img) return false;
          return {
            src: img.getAttribute("src"),
            alt: img.getAttribute("alt"),
            caption: element.querySelector("figcaption")?.textContent || null,
          };
        },
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    const {
      caption,
      source,
      "data-caption": _dataCaption,
      "data-source": _dataSource,
      ...attrs
    } = HTMLAttributes as Record<string, unknown>;
    if (!caption && !source) return ["img", attrs];
    return [
      "figure",
      { class: "ap-photo-figure" },
      ["img", attrs],
      [
        "figcaption",
        {},
        ...(caption ? [["span", { class: "ap-photo-caption" }, String(caption)]] : []),
        ...(source ? [["span", { class: "ap-photo-source" }, String(source)]] : []),
      ],
    ] as never;
  },
});

const AporiaHtml = Node.create({
  name: "aporiaHtml",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { html: textAttr("html") };
  },
  parseHTML() {
    return [{ tag: '[data-node="aporiaHtml"]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-node": "aporiaHtml",
        class: "ap-custom-html ap-custom-html-editor",
        contenteditable: "false",
      }),
      "كتلة HTML مخصصة · Custom HTML block",
    ];
  },
});

const extensions = [
  StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false } }),
  ArticleImage,
  Direction,
  ArticleAttributes,
  ArticleLayoutNode,
  AporiaCallout,
  AporiaTimeline,
  AporiaTimelineItem,
  AporiaTwo,
  AporiaComparison,
  AporiaPanel,
  AporiaEvidenceGrid,
  AporiaEvidenceCard,
  AporiaGlossary,
  AporiaGlossaryItem,
  AporiaBookGallery,
  AporiaBookCard,
  AporiaTable,
  AporiaTableRow,
  AporiaTableCell,
  AporiaHtml,
];

const paragraph = (text: string, variant?: string): RichNode => ({
  type: "paragraph",
  ...(variant ? { attrs: { variant } } : {}),
  ...(text ? { content: [{ type: "text", text }] } : {}),
});
const heading = (level: number, text: string): RichNode => ({
  type: "heading",
  attrs: { level },
  content: [{ type: "text", text }],
});
const panel = (title: string, body: string): RichNode => ({
  type: "aporiaPanel",
  content: [heading(4, title), paragraph(body)],
});

interface RichEditorProps {
  doc: RichDoc;
  locale: Locale;
  onChange: (doc: RichDoc, html: string) => void;
  preview: boolean;
  articleTemplate?: boolean;
  previewNode?: ReactNode;
}

export function RichEditor({
  doc,
  locale,
  onChange,
  preview,
  articleTemplate = false,
  previewNode,
}: RichEditorProps) {
  const ar = locale === "ar";
  const [htmlDraft, setHtmlDraft] = useState<string | null>(null);
  const editor = useEditor({
    extensions,
    content: doc,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "rt", dir: ar ? "rtl" : "ltr" },
      transformPastedHTML: (html) => DOMPurify.sanitize(html),
    },
    onUpdate: ({ editor: current }) =>
      onChange(current.getJSON() as RichDoc, DOMPurify.sanitize(current.getHTML())),
  });

  useEffect(() => {
    if (!editor) return;
    const currentDoc = editor.getJSON() as RichDoc;
    if (JSON.stringify(currentDoc) === JSON.stringify(doc)) return;

    const withoutLayout = (value: RichDoc): RichDoc => ({
      type: "doc",
      content: (value.content ?? []).filter((node) => node.type !== "articleLayout"),
    });
    const layoutOnlyChange =
      JSON.stringify(withoutLayout(currentDoc)) === JSON.stringify(withoutLayout(doc));

    if (layoutOnlyChange) {
      const nextLayout = doc.content?.find((node) => node.type === "articleLayout")?.attrs?.[
        "layout"
      ];
      let layoutPos: number | undefined;
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === "articleLayout") {
          layoutPos = pos;
          return false;
        }
        return true;
      });
      const transaction = editor.state.tr.setMeta("addToHistory", false);
      if (nextLayout && layoutPos !== undefined) {
        transaction.setNodeMarkup(layoutPos, undefined, { layout: nextLayout });
        editor.view.dispatch(transaction);
        return;
      }
      if (nextLayout && layoutPos === undefined) {
        const layoutNode = editor.schema.nodes["articleLayout"]?.create({ layout: nextLayout });
        if (layoutNode) {
          transaction.insert(0, layoutNode);
          editor.view.dispatch(transaction);
          return;
        }
      }
      if (!nextLayout && layoutPos !== undefined) {
        const layoutNode = editor.state.doc.nodeAt(layoutPos);
        if (layoutNode) {
          transaction.delete(layoutPos, layoutPos + layoutNode.nodeSize);
          editor.view.dispatch(transaction);
          return;
        }
      }
    }

    editor.commands.setContent(doc, { emitUpdate: false });
  }, [doc, editor]);

  const insert = (node: RichNode) =>
    editor
      ?.chain()
      .focus()
      .insertContent(node as never)
      .run();
  const ask = (label: string, current = "") => prompt(label, current);

  const insertImage = () => {
    const src = ask(ar ? "رابط الصورة" : "Image URL");
    if (!src || !/^(https?:\/\/|\/)/i.test(src)) return;
    const alt = ask(ar ? "وصف الصورة" : "Image description") || "";
    const caption = ask(ar ? "تعليق الصورة (اختياري)" : "Caption (optional)") || "";
    const source = ask(ar ? "مصدر الصورة (اختياري)" : "Image source (optional)") || "";
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: "image",
        attrs: { src, alt, ...(caption ? { caption } : {}), ...(source ? { source } : {}) },
      } as never)
      .run();
  };

  const editSelectedBlock = () => {
    if (!editor) return;
    if (editor.isActive("aporiaBookCard")) {
      const attrs = editor.getAttributes("aporiaBookCard") as Record<string, string>;
      const title = ask(ar ? "عنوان الكتاب" : "Book title", attrs["title"] || "");
      if (title === null) return;
      const author = ask(ar ? "المؤلف" : "Author", attrs["author"] || "") || "";
      const href = ask(ar ? "رابط الكتاب" : "Book URL", attrs["href"] || "") || "";
      const src = ask(ar ? "رابط صورة الغلاف" : "Cover image URL", attrs["src"] || "") || "";
      const alt = ask(ar ? "وصف الغلاف" : "Cover description", attrs["alt"] || "") || "";
      const note = ask(ar ? "ملاحظة قصيرة" : "Short note", attrs["note"] || "") || "";
      editor
        .chain()
        .focus()
        .updateAttributes("aporiaBookCard", { title, author, href, src, alt, note })
        .run();
      return;
    }
    if (editor.isActive("aporiaBookGallery")) {
      const attrs = editor.getAttributes("aporiaBookGallery") as Record<string, string>;
      const eyebrow = ask(ar ? "السطر العلوي" : "Eyebrow", attrs["eyebrow"] || "");
      if (eyebrow === null) return;
      const title = ask(ar ? "عنوان معرض الكتب" : "Book gallery title", attrs["title"] || "") || "";
      const intro = ask(ar ? "مقدمة المعرض" : "Gallery introduction", attrs["intro"] || "") || "";
      const note = ask(ar ? "ملاحظة ختامية" : "Closing note", attrs["note"] || "") || "";
      editor
        .chain()
        .focus()
        .updateAttributes("aporiaBookGallery", { eyebrow, title, intro, note })
        .run();
      return;
    }
    if (editor.isActive("image")) {
      const attrs = editor.getAttributes("image") as Record<string, string>;
      const alt = ask(ar ? "وصف الصورة" : "Image description", attrs["alt"] || "");
      if (alt === null) return;
      const caption = ask(ar ? "تعليق الصورة" : "Caption", attrs["caption"] || "") || "";
      const source = ask(ar ? "مصدر الصورة" : "Image source", attrs["source"] || "") || "";
      editor
        .chain()
        .focus()
        .updateAttributes("image", { alt, caption: caption || null, source: source || null })
        .run();
      return;
    }
    if (editor.isActive("blockquote")) {
      const attrs = editor.getAttributes("blockquote") as Record<string, string>;
      const citation = ask(ar ? "مصدر الاقتباس" : "Quote citation", attrs["citation"] || "");
      if (citation === null) return;
      editor
        .chain()
        .focus()
        .updateAttributes("blockquote", { citation: citation || null })
        .run();
    }
  };

  const tools = [
    { label: "Bold", icon: Bold, run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, run: () => editor?.chain().focus().toggleItalic().run() },
    {
      label: "Underline",
      icon: Underline,
      run: () => editor?.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Strike",
      icon: Strikethrough,
      run: () => editor?.chain().focus().toggleStrike().run(),
    },
    {
      label: "H2",
      icon: Heading2,
      run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "H3",
      icon: Heading3,
      run: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "H4",
      icon: Heading4,
      run: () => editor?.chain().focus().toggleHeading({ level: 4 }).run(),
    },
    { label: "Quote", icon: Quote, run: () => editor?.chain().focus().toggleBlockquote().run() },
    { label: "List", icon: List, run: () => editor?.chain().focus().toggleBulletList().run() },
    {
      label: "Numbered list",
      icon: ListOrdered,
      run: () => editor?.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Link",
      icon: LinkIcon,
      run: () => {
        const current = editor?.getAttributes("link")["href"] as string | undefined;
        const href = ask(ar ? "الرابط" : "Link URL", current || "https://");
        if (href === null) return;
        if (!href) editor?.chain().focus().unsetLink().run();
        else if (/^(https?:\/\/|\/|#)/i.test(href)) editor?.chain().focus().setLink({ href }).run();
      },
    },
    { label: "Image", icon: ImagePlus, run: insertImage },
    {
      label: "Divider",
      icon: Minus,
      run: () => editor?.chain().focus().setHorizontalRule().run(),
    },
    {
      label: "LTR",
      icon: AlignLeft,
      run: () =>
        editor
          ?.chain()
          .focus()
          .updateAttributes("paragraph", { dir: "ltr" })
          .updateAttributes("heading", { dir: "ltr" })
          .run(),
    },
    {
      label: "RTL",
      icon: AlignRight,
      run: () =>
        editor
          ?.chain()
          .focus()
          .updateAttributes("paragraph", { dir: "rtl" })
          .updateAttributes("heading", { dir: "rtl" })
          .run(),
    },
    { label: "Undo", icon: Undo, run: () => editor?.chain().focus().undo().run() },
    { label: "Redo", icon: Redo, run: () => editor?.chain().focus().redo().run() },
  ];

  const setParagraphVariant = (variant: string) => {
    if (!editor) return;
    const current = editor.getAttributes("paragraph")["variant"];
    editor
      .chain()
      .focus()
      .updateAttributes("paragraph", { variant: current === variant ? null : variant })
      .run();
  };

  const callout = (kind: string, title: string, body: string): RichNode => ({
    type: "aporiaCallout",
    attrs: { kind },
    content: [paragraph(title), paragraph(body)],
  });

  const templateTools: { label: string; run: () => void }[] = [
    { label: ar ? "فقرة افتتاحية" : "Lead", run: () => setParagraphVariant("lead") },
    { label: ar ? "نص صغير" : "Small", run: () => setParagraphVariant("small") },
    { label: ar ? "حاشية" : "Fine print", run: () => setParagraphVariant("fineprint") },
    {
      label: ar ? "تعريف" : "Definition",
      run: () =>
        insert(
          callout(
            "definition",
            ar ? "الفكرة المحورية" : "Central idea",
            ar ? "اكتب التعريف هنا." : "Write the definition here.",
          ),
        ),
    },
    {
      label: ar ? "تنبيه" : "Callout",
      run: () =>
        insert(
          callout(
            "callout",
            ar ? "ملاحظة" : "Note",
            ar ? "اكتب الملاحظة هنا." : "Write the note here.",
          ),
        ),
    },
    {
      label: ar ? "تحذير" : "Warning",
      run: () =>
        insert(
          callout(
            "warning",
            ar ? "تنبيه مهم" : "Important",
            ar ? "اكتب التحذير هنا." : "Write the warning here.",
          ),
        ),
    },
    {
      label: ar ? "اقتباس بمصدر" : "Cited quote",
      run: () => {
        const citation = ask(ar ? "مصدر الاقتباس" : "Quote citation") || "";
        insert({
          type: "blockquote",
          ...(citation ? { attrs: { citation } } : {}),
          content: [paragraph(ar ? "اكتب الاقتباس هنا." : "Write the quote here.")],
        });
      },
    },
    { label: ar ? "صورة بتعليق" : "Captioned image", run: insertImage },
    {
      label: ar ? "خط زمني" : "Timeline",
      run: () =>
        insert({
          type: "aporiaTimeline",
          content: [1, 2].map((index) => ({
            type: "aporiaTimelineItem",
            content: [
              paragraph(String(new Date().getFullYear() - (2 - index)), "year"),
              heading(4, ar ? `محطة ${index}` : `Milestone ${index}`),
              paragraph(ar ? "اشرح هذه المحطة." : "Explain this milestone."),
              {
                type: "aporiaTwo",
                content: [
                  panel(ar ? "ما يشبهه" : "What it resembles", ar ? "اكتب هنا." : "Write here."),
                  panel(
                    ar ? "ما لا يثبته" : "What it does not prove",
                    ar ? "اكتب هنا." : "Write here.",
                  ),
                ],
              },
            ],
          })),
        }),
    },
    {
      label: ar ? "لوحتان" : "Two panels",
      run: () =>
        insert({
          type: "aporiaTwo",
          content: [
            panel(ar ? "اللوحة الأولى" : "First panel", ar ? "اكتب هنا." : "Write here."),
            panel(ar ? "اللوحة الثانية" : "Second panel", ar ? "اكتب هنا." : "Write here."),
          ],
        }),
    },
    {
      label: ar ? "بطاقات دليل" : "Evidence cards",
      run: () =>
        insert({
          type: "aporiaEvidenceGrid",
          content: [1, 2].map((index) => ({
            type: "aporiaEvidenceCard",
            content: [
              paragraph(ar ? "دليل" : "Evidence", "tag"),
              heading(3, ar ? `بطاقة ${index}` : `Card ${index}`),
              paragraph(ar ? "اشرح الدليل وحدوده." : "Explain the evidence and its limits."),
            ],
          })),
        }),
    },
    {
      label: ar ? "مقارنة" : "Comparison",
      run: () =>
        insert({
          type: "aporiaComparison",
          content: [
            panel(ar ? "الوجه الأول" : "First side", ar ? "اكتب هنا." : "Write here."),
            panel(ar ? "الوجه الثاني" : "Second side", ar ? "اكتب هنا." : "Write here."),
          ],
        }),
    },
    {
      label: ar ? "معجم" : "Glossary",
      run: () =>
        insert({
          type: "aporiaGlossary",
          content: [1, 2].map((index) => ({
            type: "aporiaGlossaryItem",
            content: [
              paragraph(ar ? `مصطلح ${index}` : `Term ${index}`),
              paragraph(ar ? "تعريف المصطلح." : "Definition of the term."),
            ],
          })),
        }),
    },
    {
      label: ar ? "مصادر" : "Sources",
      run: () =>
        insert({
          type: "orderedList",
          attrs: { variant: "sources" },
          content: [1, 2].map((index) => ({
            type: "listItem",
            content: [paragraph(ar ? `المصدر ${index}` : `Source ${index}`)],
          })),
        }),
    },
    {
      label: ar ? "جدول" : "Table",
      run: () =>
        insert({
          type: "aporiaTable",
          content: [0, 1, 2].map((row) => ({
            type: "aporiaTableRow",
            content: [0, 1, 2].map((column) => ({
              type: "aporiaTableCell",
              ...(row === 0 ? { attrs: { header: true } } : {}),
              content: [
                paragraph(
                  row === 0
                    ? ar
                      ? `عمود ${column + 1}`
                      : `Column ${column + 1}`
                    : ar
                      ? "اكتب هنا"
                      : "Write here",
                ),
              ],
            })),
          })),
        }),
    },
    {
      label: ar ? "معرض كتب" : "Book gallery",
      run: () => {
        const title = ask(
          ar ? "عنوان معرض الكتب" : "Book gallery title",
          ar ? "كتب للقراءة" : "Books to read",
        );
        if (title === null) return;
        const intro = ask(ar ? "مقدمة المعرض" : "Gallery introduction") || "";
        insert({
          type: "aporiaBookGallery",
          attrs: {
            eyebrow: ar ? "المكتبة" : "Library",
            title,
            intro,
            note: "",
          },
          content: [1, 2, 3, 4].map((index) => ({
            type: "aporiaBookCard",
            attrs: {
              title: ar ? `كتاب ${index}` : `Book ${index}`,
              author: ar ? "المؤلف" : "Author",
              href: "",
              src: "",
              alt: "",
              note: "",
            },
          })),
        });
      },
    },
    {
      label: ar ? "كتلة HTML" : "HTML block",
      run: () =>
        setHtmlDraft(
          editor?.isActive("aporiaHtml")
            ? String(editor.getAttributes("aporiaHtml")["html"] || "")
            : '<div class="ap-panel">\n  <h3>عنوان</h3>\n  <p>اكتب هنا</p>\n  <button type="button">زر</button>\n</div>',
        ),
    },
    { label: ar ? "تحرير الكتلة المحددة" : "Edit selected block", run: editSelectedBlock },
  ];

  return (
    <div
      className={`editor-split ${preview ? "with-preview" : ""} ${articleTemplate ? "article-editor-split" : ""}`}
    >
      <div className="rt-wrap">
        <div className="tb">
          {tools.map((tool) => (
            <Button
              key={tool.label}
              variant="editorial"
              size="editorial"
              title={tool.label}
              aria-label={tool.label}
              onClick={tool.run}
            >
              <tool.icon size={17} />
            </Button>
          ))}
        </div>
        {articleTemplate && (
          <div
            className="tb tb-template"
            aria-label={ar ? "مكونات قالب المقال" : "Article template blocks"}
          >
            {templateTools.map((tool) => (
              <Button
                key={tool.label}
                variant="editorial"
                size="editorial"
                title={tool.label}
                onClick={tool.run}
              >
                {tool.label}
              </Button>
            ))}
          </div>
        )}
        {htmlDraft !== null && (
          <div className="ap-html-block-editor">
            <label htmlFor="ap-html-draft">
              {ar
                ? "HTML مخصص: خانة أو زر أو واجهة تفاعلية. تُحذف السكربتات تلقائيًا."
                : "Custom HTML: a box, button or interactive element. Scripts are stripped."}
            </label>
            <textarea
              id="ap-html-draft"
              className="in"
              dir="ltr"
              rows={8}
              value={htmlDraft}
              onChange={(event) => setHtmlDraft(event.target.value)}
            />
            <div
              className="ap-custom-html ap-html-preview"
              dangerouslySetInnerHTML={{ __html: sanitizeCustomHtml(htmlDraft) }}
            />
            <div className="ap-html-block-actions">
              <Button
                variant="editorial"
                size="editorial"
                onClick={() => {
                  const html = sanitizeCustomHtml(htmlDraft);
                  if (editor?.isActive("aporiaHtml"))
                    editor.chain().focus().updateAttributes("aporiaHtml", { html }).run();
                  else insert({ type: "aporiaHtml", attrs: { html } });
                  setHtmlDraft(null);
                }}
              >
                {ar ? "إدراج في المقال" : "Insert into article"}
              </Button>
              <Button variant="editorial" size="editorial" onClick={() => setHtmlDraft(null)}>
                {ar ? "إلغاء" : "Cancel"}
              </Button>
            </div>
          </div>
        )}
        <EditorContent editor={editor} />
        <div className="cnt">
          {countWords(plainText(doc))} {ar ? "كلمة" : "words"} · {readingMinutes(doc, locale)}{" "}
          {ar ? "د للقراءة" : "min read"}
        </div>
      </div>
      {preview &&
        (previewNode ?? (
          <div className="editor-preview prose" lang={locale} dir={ar ? "rtl" : "ltr"}>
            <RichContent doc={doc} />
          </div>
        ))}
    </div>
  );
}
