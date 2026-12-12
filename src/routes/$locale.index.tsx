import { createFileRoute } from "@tanstack/react-router";
import { getContent } from "@/lib/data/content.functions";
import { Home } from "@/components/site/home";
import { pageHead, websiteJsonLd } from "@/lib/seo";
export const Route = createFileRoute("/$locale/")({
  loader: () => getContent(),
  staleTime: 300000,
  head: ({ params }) => {
    const locale = params.locale === "ar" ? "ar" : "en";
    return pageHead(
      locale,
      "",
      "APORIA — " + (locale === "ar" ? "ما وراء ما نعرف." : "Beyond what we know."),
      "APORIA — A personal philosophical journal in English and Arabic.",
      { jsonLd: websiteJsonLd(locale) },
    );
  },
  component: Page,
});
function Page() {
  const { locale } = Route.useParams();
  const data = Route.useLoaderData();
  return <Home locale={locale === "ar" ? "ar" : "en"} data={data} />;
}
