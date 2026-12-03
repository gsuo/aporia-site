import { useEffect, useMemo, useRef, type ReactNode } from "react";
import type { Article, Locale } from "@/lib/domain/types";
import { prepareArticleSections, resolveArticleLayout } from "@/lib/domain/article-layout";
import { readingMinutes, safeUrl } from "@/lib/domain/richtext";
import { RichNodes } from "./rich-content";

interface ArticleTemplateProps {
  article: Article;
  locale: Locale;
  categoryName?: string | undefined;
  seriesName?: string | undefined;
  seriesNav?: ReactNode | undefined;
  preview?: boolean;
}

function AbstractArt({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 720 420"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path
          d="M-30 330C120 210 210 390 350 260S610 110 760 190"
          strokeWidth="1.2"
          opacity=".28"
        />
        <path d="M-20 280C130 160 250 330 390 210S620 70 750 140" strokeWidth="1" opacity=".22" />
        <path d="M0 380C150 280 280 420 430 300S650 180 760 240" strokeWidth="1" opacity=".18" />
        <path d="M80 90C210 30 330 150 470 80S650 20 740 70" strokeWidth=".9" opacity=".16" />
        <circle cx="548" cy="128" r="76" strokeWidth="1" opacity=".34" />
        <circle cx="548" cy="128" r="48" strokeWidth="1" opacity=".26" />
        <circle cx="548" cy="128" r="7" fill="currentColor" stroke="none" opacity=".55" />
        <path d="M472 128h152M548 52v152" strokeWidth=".8" opacity=".2" />
      </g>
    </svg>
  );
}

export function ArticleTemplate({
  article,
  locale,
  categoryName,
  seriesName,
  seriesNav,
  preview = false,
}: ArticleTemplateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const prepared = useMemo(() => prepareArticleSections(article.body_json), [article.body_json]);
  const minutes = useMemo(
    () => readingMinutes(article.body_json, article.lang),
    [article.body_json, article.lang],
  );
  const layout = useMemo(
    () => resolveArticleLayout(article, locale, { categoryName, seriesName }),
    [article, locale, categoryName, seriesName],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const progress = root.querySelector<HTMLElement>(".ap-article-progress");
    const revealItems = Array.from(root.querySelectorAll<HTMLElement>(".ap-reveal"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || preview || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("in"));
    }

    const observer =
      !reduced && !preview && "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
                  entry.target.classList.add("in");
                  observer?.unobserve(entry.target);
                }
              });
            },
            { threshold: 0, rootMargin: "0px 0px 12% 0px" },
          )
        : null;
    revealItems.forEach((item) => observer?.observe(item));

    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!progress) return;
        const rect = root.getBoundingClientRect();
        const total = Math.max(1, rect.height - window.innerHeight);
        const done = Math.min(1, Math.max(0, -rect.top / total));
        progress.style.setProperty("--p", String(done));
      });
    };
    if (!preview) {
      updateProgress();
      window.addEventListener("scroll", updateProgress, { passive: true });
      window.addEventListener("resize", updateProgress);
    }

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [preview, article.id, article.body_json]);

  const cover = safeUrl(article.cover_url);
  const featureImage = safeUrl(layout.featureImageUrl);
  const date = article.published_at || article.created_at;
  const formattedDate = date
    ? new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(date))
    : "";
  const tocLabel = locale === "ar" ? "محتويات المقال" : "In this article";
  const placeholderLabel = locale === "ar" ? "محتوى قيد الإعداد" : "Content in preparation";

  return (
    <div
      ref={rootRef}
      id="article-top"
      className={`ap-article-template${preview ? " is-preview" : ""}`}
      lang={article.lang}
      dir={article.lang === "ar" ? "rtl" : "ltr"}
    >
      {!preview && <div className="ap-article-progress" aria-hidden="true" />}
      <div className="ap-article-page">
        <section className="ap-article-hero ap-reveal">
          {cover && <img className="ap-article-hero-cover" src={cover} alt="" />}
          <div className="ap-article-hero-shade" aria-hidden="true" />
          <AbstractArt className="ap-article-hero-art" />
          <div className="ap-article-hero-copy">
            <div className="ap-article-hero-top">
              <span className="ap-eyebrow">{layout.heroEyebrow}</span>
              <span className="ap-article-mark">{layout.heroMark}</span>
            </div>
            <h1>
              {layout.heroTitle}
              {layout.heroSubtitle && <em>{layout.heroSubtitle}</em>}
            </h1>
            {article.standfirst && <p className="ap-article-standfirst">{article.standfirst}</p>}
            <div className="ap-article-meta">
              {categoryName && <span>{categoryName}</span>}
              {seriesName && <span>{seriesName}</span>}
              {formattedDate && <time dateTime={date ?? undefined}>{formattedDate}</time>}
              <span>
                {minutes} {locale === "ar" ? "دقائق قراءة" : "min read"}
              </span>
              {article.is_placeholder && <span>{placeholderLabel}</span>}
            </div>
          </div>
        </section>

        <section
          className="ap-article-stats ap-reveal"
          aria-label={locale === "ar" ? "أرقام المقال" : "Article figures"}
        >
          {layout.stats.map((stat, index) => (
            <div className="ap-article-stat" key={`${stat.value}-${stat.label}-${index}`}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </section>

        <section className="ap-article-intro ap-reveal">
          <div>
            <div className="ap-eyebrow">{layout.introEyebrow}</div>
            <h2>{layout.introTitle}</h2>
            {layout.introBody && <p>{layout.introBody}</p>}
          </div>
          <aside className="ap-article-side-note">
            <h3>{layout.sideTitle}</h3>
            <p>{layout.sideBody}</p>
          </aside>
        </section>

        <section className="ap-article-principles ap-reveal">
          {layout.principles.map((principle, index) => (
            <article key={`${principle.title}-${index}`}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{principle.title}</h3>
              <p>{principle.body}</p>
            </article>
          ))}
        </section>

        <section className="ap-article-feature-row ap-reveal">
          <article className="ap-article-feature">
            <div className="ap-eyebrow">{layout.featureEyebrow}</div>
            <h2>{layout.featureTitle}</h2>
            <p>{layout.featureBody}</p>
          </article>
          <figure className="ap-article-feature-visual">
            {featureImage ? (
              <img src={featureImage} alt={layout.featureImageAlt || article.cover_alt || ""} />
            ) : (
              <AbstractArt />
            )}
          </figure>
        </section>

        <section className="ap-article-topics ap-reveal">
          <div className="ap-article-section-head">
            <div>
              <div className="ap-eyebrow">{layout.topicsEyebrow}</div>
              <h2>{layout.topicsTitle}</h2>
            </div>
            <p>{layout.topicsIntro}</p>
          </div>
          <div className="ap-article-topic-grid">
            {layout.topics.map((topic, index) => (
              <a
                className="ap-article-topic"
                href={`#${topic.target || "article"}`}
                key={`${topic.title}-${index}`}
              >
                <span className="ap-article-topic-copy">
                  <strong>{topic.title}</strong>
                  <span>{topic.body}</span>
                </span>
                <span className="ap-article-topic-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="ap-article-start ap-reveal">
          <h2>{layout.startTitle}</h2>
          <a className="ap-article-pill" href="#article">
            {layout.startLabel}
          </a>
        </section>

        <div className="ap-article-reading" id="article">
          <div className="ap-article-body prose">
            {prepared.sections.map((section, index) => (
              <section className="ap-article-section ap-reveal" key={section.id}>
                {section.title && article.lang !== "ar" && (
                  <div className="ap-eyebrow">
                    {String(index + 1).padStart(2, "0")} / {locale === "ar" ? "قسم" : "Section"}
                  </div>
                )}
                <RichNodes nodes={section.nodes} />
              </section>
            ))}
          </div>

          <aside className="ap-article-toc" aria-label={tocLabel}>
            <div className="ap-eyebrow">{tocLabel}</div>
            {prepared.toc.length > 0 ? (
              <nav>
                {prepared.toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={item.level === 3 ? "is-sub" : undefined}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            ) : (
              <p>{layout.introTitle}</p>
            )}
          </aside>
        </div>

        {seriesNav}

        <section className="ap-article-end ap-reveal">
          <div className="ap-eyebrow">{layout.endEyebrow}</div>
          <h2>{layout.endTitle}</h2>
          <p>{layout.endBody}</p>
          <a className="ap-article-pill" href="#article-top">
            {layout.endLabel}
          </a>
        </section>
      </div>
    </div>
  );
}
