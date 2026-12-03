import type { Json } from "@/integrations/supabase/types";
import { EMPTY_DOC, type Locale } from "./types";
import { newArticleDoc } from "./article-layout";

export const contentTables = [
  "articles",
  "thoughts",
  "practices",
  "books",
  "categories",
  "series",
] as const;
export type ContentTable = (typeof contentTables)[number];
export type ContentRecord = Record<string, Json | undefined> & { id: string };
export const recordString = (record: ContentRecord, key: string) =>
  typeof record[key] === "string" ? String(record[key]) : "";
export const recordTitle = (record: ContentRecord, locale: Locale) =>
  recordString(record, locale === "ar" ? "name_ar" : "name_en") ||
  recordString(record, locale === "ar" ? "title_ar" : "title_en") ||
  recordString(record, "title") ||
  recordString(record, "slug");

/** Pure record defaults; IDs are supplied by the UI, never generated during module evaluation. */
export function newRecord(
  table: ContentTable,
  locale: Locale,
  id: string,
  slugId: string,
): ContentRecord {
  const base: ContentRecord = { id, slug: "untitled-" + slugId.slice(0, 8), is_placeholder: false };
  if (table === "categories")
    return {
      ...base,
      name_en: "",
      name_ar: "",
      description_en: "",
      description_ar: "",
      sort_order: 0,
    };
  if (table === "series")
    return {
      ...base,
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      sort_order: 0,
      status: "draft",
    };
  Object.assign(base, { lang: locale, status: "draft", title: "", published_at: null });
  if (["articles", "thoughts", "practices"].includes(table))
    Object.assign(base, {
      body_json: (table === "articles" ? newArticleDoc() : EMPTY_DOC) as unknown as Json,
      body_html: "",
    });
  if (table === "articles")
    Object.assign(base, {
      standfirst: "",
      category: null,
      series: null,
      series_order: null,
      featured: false,
      reading_minutes: 1,
    });
  if (table === "thoughts") Object.assign(base, { category: null, media: [] });
  if (table === "practices")
    Object.assign(base, {
      summary: "",
      duration_minutes: 10,
      description_json: EMPTY_DOC as unknown as Json,
      steps: [],
      media: [],
      sort_order: 0,
    });
  if (table === "books")
    Object.assign(base, {
      author: "",
      kind: "Book",
      tone: "stone",
      sort_order: 0,
      allow_download: false,
    });
  return base;
}

export function recordPayload(record: ContentRecord) {
  const payload = { ...record };
  for (const key of ["created_at", "updated_at", "search"]) delete payload[key];
  return payload;
}

export function coverUpdate(path: string, url: string): Record<string, Json> {
  return { cover_path: path, cover_url: url };
}
