// Pure helpers for categories and series. No framework or database imports.
import type { Article, Category, Locale, Series, Thought } from './types';

export const categoryName = (c: Category, loc: Locale): string => (loc === 'ar' ? c.name_ar || c.name_en : c.name_en || c.name_ar);
export const categoryDescription = (c: Category, loc: Locale): string => (loc === 'ar' ? c.description_ar || c.description_en : c.description_en || c.description_ar);
export const seriesTitle = (s: Series, loc: Locale): string => (loc === 'ar' ? s.title_ar || s.title_en : s.title_en || s.title_ar);
export const seriesDescription = (s: Series, loc: Locale): string => (loc === 'ar' ? s.description_ar || s.description_en : s.description_en || s.description_ar);

/** Parts of one series in reading order (items without an order go last, then by date). */
export function seriesParts(series: Series, articles: Article[]): Article[] {
  return articles
    .filter((a) => a.series === series.slug)
    .sort((a, b) => (a.series_order ?? 1e6) - (b.series_order ?? 1e6) || (a.published_at ?? '').localeCompare(b.published_at ?? ''));
}

/** Where an article sits in its series: 1-based index, total, and neighbours. */
export function seriesPosition(article: Article, series: Series, articles: Article[]) {
  const parts = seriesParts(series, articles);
  const i = parts.findIndex((p) => p.slug === article.slug);
  return { index: i + 1, total: parts.length, prev: i > 0 ? parts[i - 1] : null, next: i >= 0 && i < parts.length - 1 ? parts[i + 1] : null, parts };
}

/** Everything filed under a category. */
export function inCategory(category: Category, articles: Article[], thoughts: Thought[]) {
  return { articles: articles.filter((a) => a.category === category.slug), thoughts: thoughts.filter((t) => t.category === category.slug) };
}
