// SEO head builder: canonical/hreflang, Open Graph, Twitter cards and JSON-LD.
// The public origin comes from VITE_PUBLIC_SITE_URL (set in netlify.toml);
// the fallback keeps canonical/OG URLs absolute even if the env var is absent.
const FALLBACK_ORIGIN = "https://aa9.netlify.app";
export const DEFAULT_OG_IMAGE_PATH = "/media/cover-krea-papercutout-1920x1200.webp";

export function siteOrigin(): string {
  const origin = import.meta.env["VITE_PUBLIC_SITE_URL"] as string | undefined;
  return (origin?.trim() || FALLBACK_ORIGIN).replace(/\/+$/, "");
}

/** Percent-encode each path segment (Arabic slugs) without touching slashes. */
export function encodePath(path: string): string {
  return path
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
}

export function defaultOgImage(): string {
  return siteOrigin() + DEFAULT_OG_IMAGE_PATH;
}

export function absoluteUrl(locale: string, path = ""): string {
  const suffix = encodePath(path);
  return `${siteOrigin()}/${locale}${suffix ? "/" + suffix : ""}`;
}

/**
 * A cover URL is only usable as og:image when it is permanent. Signed storage
 * URLs expire (token query / /object/sign/ path), so they are rejected and the
 * caller falls back to the permanent default cover.
 */
export function permanentImage(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return siteOrigin() + url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.pathname.includes("/object/sign/")) return null;
    if (parsed.searchParams.has("token") || parsed.searchParams.has("signature")) return null;
    return url;
  } catch {
    return null;
  }
}

export interface PageHeadOptions {
  type?: "website" | "article";
  /** Absolute permanent image URL; defaults to the site cover. */
  image?: string | null | undefined;
  imageAlt?: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  /** Locale the canonical URL should use (an article's own language). */
  canonicalLocale?: string;
  /** Locales that really exist for this page; defaults to both. */
  alternateLocales?: string[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const OG_LOCALES: Record<string, string> = { ar: "ar_AR", en: "en_US" };

export function pageHead(
  locale: string,
  path: string,
  title: string,
  description: string,
  options: PageHeadOptions = {},
) {
  const canonicalLocale = options.canonicalLocale ?? locale;
  const canonical = absoluteUrl(canonicalLocale, path);
  const image = options.image ?? siteOrigin() + DEFAULT_OG_IMAGE_PATH;
  const alternates = options.alternateLocales ?? ["en", "ar"];
  const meta: Record<string, string>[] = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: options.type ?? "website" },
    { property: "og:url", content: canonical },
    { property: "og:site_name", content: "APORIA" },
    { property: "og:locale", content: OG_LOCALES[canonicalLocale] ?? "en_US" },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1920" },
    { property: "og:image:height", content: "1200" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
  ];
  if (options.imageAlt) {
    meta.push({ property: "og:image:alt", content: options.imageAlt });
    meta.push({ name: "twitter:image:alt", content: options.imageAlt });
  }
  if (options.type === "article") {
    if (options.publishedTime)
      meta.push({ property: "article:published_time", content: options.publishedTime });
    if (options.modifiedTime)
      meta.push({ property: "article:modified_time", content: options.modifiedTime });
  }
  const links = [
    { rel: "canonical", href: canonical },
    ...alternates.map((alt) => ({
      rel: "alternate",
      hrefLang: alt,
      href: absoluteUrl(alt, path),
    })),
    { rel: "alternate", hrefLang: "x-default", href: absoluteUrl(alternates[0] ?? "en", path) },
  ];
  const scripts = options.jsonLd
    ? (Array.isArray(options.jsonLd) ? options.jsonLd : [options.jsonLd]).map((entry) => ({
        type: "application/ld+json",
        children: JSON.stringify(entry).replaceAll("<", "\\u003c"),
      }))
    : undefined;
  return { meta, links, ...(scripts ? { scripts } : {}) };
}

export function websiteJsonLd(locale: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "APORIA",
    url: absoluteUrl(locale),
    inLanguage: locale,
    description: "APORIA — A personal philosophical journal in English and Arabic.",
  };
}

export interface ArticleSeoInput {
  locale: string;
  slug: string;
  title: string;
  description: string;
  image: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
}

export function articleJsonLd(input: ArticleSeoInput): Record<string, unknown> {
  const url = absoluteUrl(input.locale, `essays/${input.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    image: [input.image],
    inLanguage: input.locale,
    ...(input.publishedTime ? { datePublished: input.publishedTime } : {}),
    ...(input.modifiedTime ? { dateModified: input.modifiedTime } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@type": "Organization", name: "APORIA", url: siteOrigin() },
    publisher: { "@type": "Organization", name: "APORIA", url: siteOrigin() },
    isPartOf: { "@type": "WebSite", name: "APORIA", url: absoluteUrl(input.locale) },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; locale: string; path?: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.locale, item.path ?? ""),
    })),
  };
}
