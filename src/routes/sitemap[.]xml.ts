import { createFileRoute } from "@tanstack/react-router";
import { getContent } from "@/lib/data/content.functions";
import { absoluteUrl } from "@/lib/seo";

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  alternates?: { hreflang: string; href: string }[];
}

function entryXml(entry: SitemapEntry): string {
  const alternates = (entry.alternates ?? [])
    .map(
      (alt) =>
        `<xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${escapeXml(alt.href)}"/>`,
    )
    .join("");
  const lastmod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
  return `<url><loc>${escapeXml(entry.loc)}</loc>${lastmod}${alternates}</url>`;
}

/** Bilingual section pages exist in both locales, so they cross-reference. */
function bilingual(path: string, lastmod?: string): SitemapEntry[] {
  const alternates = ["en", "ar"].map((locale) => ({
    hreflang: locale,
    href: absoluteUrl(locale, path),
  }));
  alternates.push({ hreflang: "x-default", href: absoluteUrl("en", path) });
  return ["en", "ar"].map((locale) => ({
    loc: absoluteUrl(locale, path),
    ...(lastmod ? { lastmod } : {}),
    alternates,
  }));
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const data = await getContent();
        const entries: SitemapEntry[] = [];
        for (const path of [
          "",
          "thoughts",
          "essays",
          "practices",
          "library",
          "categories",
          "series",
        ]) {
          entries.push(...bilingual(path));
        }
        // An article exists only in its own language: list it once, under that
        // locale, with a self-referencing hreflang alternate.
        for (const article of data.articles) {
          const path = `essays/${article.slug}`;
          entries.push({
            loc: absoluteUrl(article.lang, path),
            lastmod: article.updated_at ?? article.published_at ?? article.created_at,
            alternates: [
              { hreflang: article.lang, href: absoluteUrl(article.lang, path) },
              { hreflang: "x-default", href: absoluteUrl(article.lang, path) },
            ],
          });
        }
        for (const category of data.categories)
          entries.push(...bilingual(`category/${category.slug}`));
        for (const series of data.series) entries.push(...bilingual(`series/${series.slug}`));
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ' +
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">' +
          entries.map(entryXml).join("") +
          "</urlset>";
        return new Response(xml, {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=300" },
        });
      },
    },
  },
});
