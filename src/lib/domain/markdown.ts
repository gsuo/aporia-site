// A deliberately small Markdown → Tiptap JSON converter. It only exists so the local placeholder
// content (src/content/*.md) flows through the exact same renderer as database content.
// Supported: ## / ### headings, paragraphs, > quotes, "1." and "-" lists, images, **bold**, *italic*, [links](url).
import type { RichDoc, RichNode } from './types';

function assetUrl(src: string): string {
  return /^(https?:|\/)/i.test(src) ? src : `/${src}`;
}

function inline(text: string): RichNode[] {
  const nodes: RichNode[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  for (const part of parts) {
    let m: RegExpMatchArray | null;
    if ((m = part.match(/^\*\*([^*]+)\*\*$/))) {
      nodes.push({ type: 'text', text: m[1] ?? '', marks: [{ type: 'bold' }] });
    } else if ((m = part.match(/^\*([^*]+)\*$/))) {
      nodes.push({ type: 'text', text: m[1] ?? '', marks: [{ type: 'italic' }] });
    } else if ((m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) {
      nodes.push({ type: 'text', text: m[1] ?? '', marks: [{ type: 'link', attrs: { href: m[2] ?? '' } }] });
    } else {
      nodes.push({ type: 'text', text: part });
    }
  }
  return nodes;
}

const paragraph = (text: string): RichNode => ({ type: 'paragraph', content: inline(text) });

export function markdownToDoc(markdown: string): RichDoc {
  const blocks = markdown.replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const content: RichNode[] = [];

  for (const block of blocks) {
    let m: RegExpMatchArray | null;
    if ((m = block.match(/^(#{2,3})\s+(.+)$/))) {
      content.push({ type: 'heading', attrs: { level: m[1]?.length ?? 2 }, content: inline(m[2] ?? '') });
    } else if ((m = block.match(/^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)$/))) {
      content.push({ type: 'image', attrs: { src: assetUrl(m[2] ?? ''), alt: m[1] ?? '', title: m[3] ?? null } });
    } else if (block.startsWith('>')) {
      const text = block.split('\n').map((l) => l.replace(/^>\s?/, '')).join(' ');
      content.push({ type: 'blockquote', content: [paragraph(text)] });
    } else if (/^\d+\.\s/.test(block)) {
      const items = block.split('\n').map((l) => l.replace(/^\d+\.\s+/, ''));
      content.push({
        type: 'orderedList',
        attrs: { start: 1 },
        content: items.map((i) => ({ type: 'listItem', content: [paragraph(i)] })),
      });
    } else if (/^[-*]\s/.test(block)) {
      const items = block.split('\n').map((l) => l.replace(/^[-*]\s+/, ''));
      content.push({
        type: 'bulletList',
        content: items.map((i) => ({ type: 'listItem', content: [paragraph(i)] })),
      });
    } else {
      content.push(paragraph(block.replace(/\n/g, ' ')));
    }
  }
  return { type: 'doc', content };
}

/** Plain paragraphs → document (used for thoughts.json). */
export function paragraphsToDoc(paragraphs: string[]): RichDoc {
  return { type: 'doc', content: paragraphs.map((p) => paragraph(p)) };
}

export interface Frontmatter {
  data: Record<string, string>;
  body: string;
}

/** `key: value` lines between `---` fences; splits on the FIRST colon so titles may contain ":". */
export function parseFrontmatter(raw: string): Frontmatter {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of (m[1] ?? '').split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { data, body: m[2] ?? '' };
}

/**
 * Practices keep their description and an "## Instructions" ordered list in one file.
 * Returns the description markdown and the instruction steps separately.
 */
export function splitPractice(body: string): { description: string; steps: string[] } {
  const idx = body.search(/^##\s+Instructions\s*$/im);
  if (idx === -1) return { description: body.trim(), steps: [] };
  const description = body.slice(0, idx).trim();
  const steps = body
    .slice(idx)
    .split('\n')
    .filter((l) => /^\d+\.\s/.test(l.trim()))
    .map((l) => l.trim().replace(/^\d+\.\s+/, ''));
  return { description, steps };
}
