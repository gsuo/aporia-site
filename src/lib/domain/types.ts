// Domain types shared by every layer. Column names mirror supabase/schema.sql.

export type Locale = 'en' | 'ar';
export type Status = 'draft' | 'published';
export interface RichAttrs extends Record<string, unknown> {
  level?: number;
  id?: string;
  dir?: string;
  src?: string | null;
  alt?: string | null;
  href?: string | null;
  variant?: string | null;
  kind?: string | null;
  caption?: string | null;
  citation?: string | null;
  header?: boolean;
  eyebrow?: string | null;
  title?: string | null;
  intro?: string | null;
  note?: string | null;
  author?: string | null;
  layout?: unknown;
}

export interface RichMark {
  type: string;
  attrs?: RichAttrs;
}
export interface RichNode {
  type: string;
  attrs?: RichAttrs;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
}
/** Tiptap / ProseMirror JSON document. */
export interface RichDoc {
  type: 'doc';
  content?: RichNode[];
}

export type MediaKind = 'image' | 'video' | 'audio';
export interface MediaItem {
  kind: MediaKind;
  url: string;
  alt?: string | null;
  poster?: string;
  /** CSS aspect-ratio, e.g. "16/10". */
  ratio?: string;
  /** Storage path, kept so the admin can delete the file. */
  path?: string;
}

interface Base {
  id: string;
  lang: Locale;
  status: Status;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  is_placeholder: boolean;
}

export interface Thought extends Base {
  body_json: RichDoc;
  media: MediaItem[];
  /** Category slug ('' = uncategorised). */
  category: string;
}

/** Admin-managed taxonomy. Applies to articles and short articles. Names are bilingual. */
export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  sort_order: number;
  is_placeholder: boolean;
}

/** An ordered run of articles read part by part ("Part 2 of 5"). Bilingual title and description. */
export interface Series {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  status: Status;
  sort_order: number;
  is_placeholder: boolean;
}

export interface Article extends Base {
  slug: string;
  title: string;
  standfirst: string;
  /** Category slug ('' = uncategorised). */
  category: string;
  /** Series slug, or null when the article stands alone. */
  series: string | null;
  /** 1-based position inside the series. */
  series_order: number | null;
  cover_url: string | null;
  cover_alt: string;
  body_json: RichDoc;
  featured: boolean;
  reading_minutes: number;
}

export interface Practice extends Base {
  slug: string;
  title: string;
  summary: string;
  duration_minutes: number | null;
  description_json: RichDoc;
  steps: string[];
  media: MediaItem[];
  sort_order: number;
}

export type BookTone = 'stone' | 'night' | 'earth';

export interface Book extends Base {
  slug: string;
  title: string;
  author: string;
  kind: string;
  tone: BookTone;
  cover_url: string | null;
  pdf_url: string | null;
  pages: number | null;
  file_size: number | null;
  allow_download: boolean;
  sort_order: number;
}

export interface Page<T> {
  items: T[];
  hasMore: boolean;
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export const EMPTY_DOC: RichDoc = { type: 'doc', content: [] };
