import DOMPurify from "dompurify";

/**
 * Sanitize an author-written custom HTML block for safe display inside an article.
 * Interactive but script-free elements are allowed (details/summary, buttons,
 * inputs, selects, progress); scripts, frames, forms, event handlers and
 * javascript:/data: URLs are stripped. Works in the browser and during SSR
 * when a window exists; without one it falls back to a conservative strip.
 */
const ALLOWED_TAGS = [
  "a",
  "abbr",
  "article",
  "aside",
  "b",
  "blockquote",
  "br",
  "button",
  "caption",
  "cite",
  "code",
  "dd",
  "details",
  "div",
  "dl",
  "dt",
  "em",
  "figcaption",
  "figure",
  "footer",
  "h2",
  "h3",
  "h4",
  "h5",
  "header",
  "hr",
  "i",
  "img",
  "input",
  "kbd",
  "label",
  "li",
  "mark",
  "meter",
  "ol",
  "option",
  "p",
  "pre",
  "progress",
  "q",
  "s",
  "section",
  "select",
  "small",
  "span",
  "strong",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "textarea",
  "th",
  "thead",
  "time",
  "tr",
  "u",
  "ul",
];
const ALLOWED_ATTR = [
  "alt",
  "aria-label",
  "aria-hidden",
  "checked",
  "class",
  "colspan",
  "dir",
  "disabled",
  "for",
  "height",
  "href",
  "id",
  "lang",
  "max",
  "min",
  "name",
  "open",
  "placeholder",
  "rel",
  "rowspan",
  "selected",
  "src",
  "step",
  "style",
  "target",
  "title",
  "type",
  "value",
  "width",
];

export function sanitizeCustomHtml(html: string): string {
  const purify = (DOMPurify as { sanitize?: unknown }).sanitize
    ? DOMPurify
    : typeof window !== "undefined"
      ? DOMPurify(window)
      : null;
  if (!purify) {
    return html
      .replace(
        /<\s*(script|iframe|object|embed|form|link|meta|style)[\s\S]*?(?:<\/\s*\1\s*>|\/>)/gi,
        "",
      )
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|data|vbscript):[^"']*\2/gi, "$1=$2#$2");
  }
  const clean = purify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    FORBID_TAGS: [
      "script",
      "iframe",
      "object",
      "embed",
      "form",
      "link",
      "meta",
      "style",
      "svg",
      "math",
    ],
    FORBID_ATTR: ["onclick", "onerror", "onload", "onmouseover", "formaction", "xlink:href"],
    ALLOW_DATA_ATTR: false,
  });
  // Force safe link behaviour and drop unsafe URLs that survived as relative tricks.
  return clean
    .replace(/<a\b([^>]*?)href\s*=\s*(["'])(?!https?:\/\/|\/|#|mailto:)[^"']*\2/gi, '<a$1href="#"')
    .replace(/<a\b(?![^>]*\brel=)([^>]*?)>/gi, '<a$1 rel="noopener noreferrer">')
    .replace(/<img\b([^>]*?)src\s*=\s*(["'])(?!https?:\/\/|\/)[^"']*\2/gi, "<img$1");
}
