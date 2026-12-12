import { createFileRoute } from "@tanstack/react-router";
import { getContent } from "@/lib/data/content.functions";
import { JournalPage } from "@/components/site/journal-page";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  defaultOgImage,
  pageHead,
  permanentImage,
} from "@/lib/seo";
import { dictionaries } from "@/lib/i18n/dictionaries";
export const Route = createFileRoute("/$locale/$")({
  loader: () => getContent(),
  staleTime: 300000,
  head: ({ params, loaderData }) => {
    const rawPath = params._splat ?? "";
    const decode = (s?: string) => {
      if (!s) return s;
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    };
    const path = rawPath.split("/").map(decode).join("/");
    const locale = params.locale === "ar" ? "ar" : "en";
    const [section, slug] = path.split("/");
    const article = loaderData?.articles.find((a) => path === `essays/${a.slug}`);
    const category =
      section === "category" ? loaderData?.categories.find((c) => c.slug === slug) : undefined;
    const series =
      section === "series" ? loaderData?.series.find((s) => s.slug === slug) : undefined;
    const book = section === "library" ? loaderData?.books.find((b) => b.slug === slug) : undefined;
    const title =
      article?.title ??
      category?.[locale === "ar" ? "name_ar" : "name_en"] ??
      series?.[locale === "ar" ? "title_ar" : "title_en"] ??
      book?.title ??
      dictionaries[locale][section as keyof typeof dictionaries.en] ??
      "Journal";
    const description =
      article?.standfirst ?? `APORIA ${title} — a philosophical journal in English and Arabic.`;
    if (article) {
      const image = permanentImage(article.cover_url);
      const published = article.published_at ?? article.created_at;
      return pageHead(locale, path, `${title} — APORIA`, description, {
        type: "article",
        canonicalLocale: article.lang,
        alternateLocales: [article.lang],
        image: image ?? undefined,
        imageAlt: article.cover_alt || article.title,
        publishedTime: published,
        modifiedTime: article.updated_at,
        jsonLd: [
          articleJsonLd({
            locale: article.lang,
            slug: article.slug,
            title: article.title,
            description,
            image: image ?? defaultOgImage(),
            publishedTime: published,
            modifiedTime: article.updated_at,
          }),
          breadcrumbJsonLd([
            { name: "APORIA", locale: article.lang },
            {
              name: dictionaries[article.lang].essays ?? "Essays",
              locale: article.lang,
              path: "essays",
            },
            { name: article.title, locale: article.lang, path },
          ]),
        ],
      });
    }
    return pageHead(locale, path, `${title} — APORIA`, description, {
      jsonLd: breadcrumbJsonLd([
        { name: "APORIA", locale },
        { name: title, locale, path },
      ]),
    });
  },
  component: Page,
});
function Page() {
  const { locale, _splat } = Route.useParams();
  return (
    <JournalPage
      locale={locale === "ar" ? "ar" : "en"}
      path={_splat ?? ""}
      data={Route.useLoaderData()}
    />
  );
}
