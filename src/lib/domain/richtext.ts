import { slugify } from './slug';
import type { Locale, RichDoc, RichNode, TocItem } from './types';

const BLOCK_TYPES = new Set([
  'paragraph',
  'heading',
  'blockquote',
  'listItem',
  'bulletList',
  'orderedList',
  'horizontalRule',
  'figure',
  'aporiaCallout',
  'aporiaTimeline',
  'aporiaTimelineItem',
  'aporiaTwo',
  'aporiaPanel',
  'aporiaEvidenceGrid',
  'aporiaEvidenceCard',
  'aporiaComparison',
  'aporiaGlossary',
  'aporiaGlossaryItem',
  'aporiaBookGallery',
  'aporiaTable',
  'aporiaTableRow',
]);

function collect(node: RichNode, out: string[]): void {
  if (typeof node.text === 'string') out.push(node.text);
  if (node.content) {
    for (const child of node.content) collect(child, out);
  }
  if (BLOCK_TYPES.has(node.type)) out.push(' ');
}

export function nodeText(node: RichNode): string {
  const out: string[] = [];
  collect(node, out);
  return out.join('').replace(/\s+/g, ' ').trim();
}

export function plainText(doc: RichDoc | null | undefined): string {
  if (!doc?.content) return '';
  return nodeText({ type: 'doc', content: doc.content });
}

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Reading speed: ~220 wpm Latin, ~180 wpm Arabic. Never below one minute. */
export function readingMinutes(doc: RichDoc | null | undefined, lang: Locale): number {
  const words = countWords(plainText(doc));
  return Math.max(1, Math.ceil(words / (lang === 'ar' ? 180 : 220)));
}

export function isEmptyDoc(doc: RichDoc | null | undefined): boolean {
  return plainText(doc).length === 0 && !hasMedia(doc);
}

function hasMedia(doc: RichDoc | null | undefined): boolean {
  let found = false;
  const visit = (n: RichNode) => {
    if (n.type === 'image' || n.type === 'video') found = true;
    n.content?.forEach(visit);
  };
  doc?.content?.forEach(visit);
  return found;
}

/**
 * Walks top-level H2/H3 headings, gives each a unique stable id (Unicode-safe) and returns both the
 * annotated document (so the renderer emits matching `id` attributes) and the table of contents.
 */
export function prepareDoc(doc: RichDoc): { doc: RichDoc; toc: TocItem[] } {
  const used = new Map<string, number>();
  const toc: TocItem[] = [];

  const visit = (node: RichNode, topLevel = false): RichNode => {
    if (topLevel && node.type === 'heading') {
      const level = Number(node.attrs?.level ?? 2);
      if (level === 2 || level === 3) {
        const text = nodeText(node);
        let id = slugify(text);
        const count = (used.get(id) ?? 0) + 1;
        used.set(id, count);
        if (count > 1) id = `${id}-${count}`;
        toc.push({ id, text, level });
        return { ...node, attrs: { ...node.attrs, id } };
      }
    }
    return node.content ? { ...node, content: node.content.map((child) => visit(child)) } : node;
  };

  return { doc: { ...doc, content: (doc.content ?? []).map((node) => visit(node, true)) }, toc };
}

/** Allow web, site-relative and in-page links; reject script/data URLs. */
export function safeUrl(value: unknown): string | undefined {
  return typeof value === "string" && /^(https?:\/\/|\/|#)/i.test(value) ? value : undefined;
}
