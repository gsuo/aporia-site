import { countWords, nodeText, plainText, prepareDoc, readingMinutes } from "./richtext";
import type { Article, Locale, RichDoc, RichNode, TocItem } from "./types";

export interface ArticleLayoutStat {
  value: string;
  label: string;
}

export interface ArticleLayoutCard {
  title: string;
  body: string;
}

export interface ArticleLayoutTopic extends ArticleLayoutCard {
  target: string;
}

/**
 * Editorial front-matter for the long-form article template.
 *
 * It is stored in a dedicated first node inside the existing body_json column,
 * so the template needs no database migration. Blank values are deliberate:
 * the renderer derives them from the article title, standfirst, cover and
 * headings, while any value entered in the admin editor overrides that
 * derivation for this article only.
 */
export interface ArticleLayout {
  version: 1;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroMark: string;
  stats: ArticleLayoutStat[];
  introEyebrow: string;
  introTitle: string;
  introBody: string;
  sideTitle: string;
  sideBody: string;
  principles: ArticleLayoutCard[];
  featureEyebrow: string;
  featureTitle: string;
  featureBody: string;
  featureImageUrl: string;
  featureImageAlt: string;
  topicsEyebrow: string;
  topicsTitle: string;
  topicsIntro: string;
  topics: ArticleLayoutTopic[];
  startTitle: string;
  startLabel: string;
  endEyebrow: string;
  endTitle: string;
  endBody: string;
  endLabel: string;
}

export interface ArticleSection {
  id: string;
  title: string;
  nodes: RichNode[];
  excerpt: string;
}

export const ARTICLE_LAYOUT_NODE = "articleLayout";

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

function fixedStats(value: unknown): ArticleLayoutStat[] {
  const rows = Array.isArray(value) ? value : [];
  return Array.from({ length: 4 }, (_, index) => {
    const row = record(rows[index]);
    return { value: text(row["value"]), label: text(row["label"]) };
  });
}

function fixedCards(value: unknown): ArticleLayoutCard[] {
  const rows = Array.isArray(value) ? value : [];
  return Array.from({ length: 4 }, (_, index) => {
    const row = record(rows[index]);
    return { title: text(row["title"]), body: text(row["body"]) };
  });
}

function fixedTopics(value: unknown): ArticleLayoutTopic[] {
  const rows = Array.isArray(value) ? value : [];
  return Array.from({ length: 6 }, (_, index) => {
    const row = record(rows[index]);
    return { title: text(row["title"]), body: text(row["body"]), target: text(row["target"]) };
  });
}

export function emptyArticleLayout(): ArticleLayout {
  return {
    version: 1,
    heroEyebrow: "",
    heroTitle: "",
    heroSubtitle: "",
    heroMark: "",
    stats: fixedStats([]),
    introEyebrow: "",
    introTitle: "",
    introBody: "",
    sideTitle: "",
    sideBody: "",
    principles: fixedCards([]),
    featureEyebrow: "",
    featureTitle: "",
    featureBody: "",
    featureImageUrl: "",
    featureImageAlt: "",
    topicsEyebrow: "",
    topicsTitle: "",
    topicsIntro: "",
    topics: fixedTopics([]),
    startTitle: "",
    startLabel: "",
    endEyebrow: "",
    endTitle: "",
    endBody: "",
    endLabel: "",
  };
}

export function normalizeArticleLayout(value: unknown): ArticleLayout {
  const source = record(value);
  const empty = emptyArticleLayout();
  return {
    ...empty,
    heroEyebrow: text(source["heroEyebrow"]),
    heroTitle: text(source["heroTitle"]),
    heroSubtitle: text(source["heroSubtitle"]),
    heroMark: text(source["heroMark"]),
    stats: fixedStats(source["stats"]),
    introEyebrow: text(source["introEyebrow"]),
    introTitle: text(source["introTitle"]),
    introBody: text(source["introBody"]),
    sideTitle: text(source["sideTitle"]),
    sideBody: text(source["sideBody"]),
    principles: fixedCards(source["principles"]),
    featureEyebrow: text(source["featureEyebrow"]),
    featureTitle: text(source["featureTitle"]),
    featureBody: text(source["featureBody"]),
    featureImageUrl: text(source["featureImageUrl"]),
    featureImageAlt: text(source["featureImageAlt"]),
    topicsEyebrow: text(source["topicsEyebrow"]),
    topicsTitle: text(source["topicsTitle"]),
    topicsIntro: text(source["topicsIntro"]),
    topics: fixedTopics(source["topics"]),
    startTitle: text(source["startTitle"]),
    startLabel: text(source["startLabel"]),
    endEyebrow: text(source["endEyebrow"]),
    endTitle: text(source["endTitle"]),
    endBody: text(source["endBody"]),
    endLabel: text(source["endLabel"]),
  };
}

export function articleLayoutNode(layout: ArticleLayout = emptyArticleLayout()): RichNode {
  return {
    type: ARTICLE_LAYOUT_NODE,
    attrs: { layout: normalizeArticleLayout(layout) as unknown as Record<string, unknown> },
  };
}

export function extractArticleLayout(doc: RichDoc | null | undefined): ArticleLayout {
  const node = doc?.content?.find((item) => item.type === ARTICLE_LAYOUT_NODE);
  return normalizeArticleLayout(node?.attrs?.layout);
}

export function stripArticleLayout(doc: RichDoc | null | undefined): RichDoc {
  return {
    type: "doc",
    content: (doc?.content ?? []).filter((item) => item.type !== ARTICLE_LAYOUT_NODE),
  };
}

export function withArticleLayout(doc: RichDoc | null | undefined, layout: ArticleLayout): RichDoc {
  const body = stripArticleLayout(doc);
  return { type: "doc", content: [articleLayoutNode(layout), ...(body.content ?? [])] };
}

export function newArticleDoc(): RichDoc {
  return { type: "doc", content: [articleLayoutNode(), { type: "paragraph" }] };
}

function excerpt(value: string, limit = 170): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit).trim()}…`;
}

function firstParagraphText(nodes: RichNode[]): string {
  for (const node of nodes) {
    if (node.type === "paragraph") {
      const value = nodeText(node);
      if (value) return value;
    }
    if (node.content) {
      const nested = firstParagraphText(node.content);
      if (nested) return nested;
    }
  }
  return "";
}

export function prepareArticleSections(doc: RichDoc): {
  sections: ArticleSection[];
  toc: TocItem[];
} {
  const prepared = prepareDoc(stripArticleLayout(doc));
  const sections: ArticleSection[] = [];
  let current: ArticleSection | undefined;

  for (const node of prepared.doc.content ?? []) {
    const level = Number(node.attrs?.level ?? 0);
    if (node.type === "heading" && level === 2) {
      current = {
        id: typeof node.attrs?.id === "string" ? node.attrs.id : `section-${sections.length + 1}`,
        title: nodeText(node),
        nodes: [node],
        excerpt: "",
      };
      sections.push(current);
      continue;
    }
    if (!current) {
      current = { id: "article-opening", title: "", nodes: [], excerpt: "" };
      sections.push(current);
    }
    current.nodes.push(node);
  }

  for (const section of sections) {
    section.excerpt = excerpt(firstParagraphText(section.nodes.slice(section.title ? 1 : 0)));
  }

  return {
    sections: sections.filter((section) => section.nodes.length > 0),
    toc: prepared.toc,
  };
}

function splitTitle(title: string): { title: string; subtitle: string } {
  const match = title.match(/^(.{3,}?)\s+[—–-]\s+(.+)$/);
  if (!match) return { title, subtitle: "" };
  return { title: (match[1] ?? title).trim(), subtitle: (match[2] ?? "").trim() };
}

const copy = {
  ar: {
    researchNote: "APORIA · مقال بحثي",
    sections: "أقسام مترابطة",
    minutes: "دقيقة قراءة",
    words: "كلمة",
    year: "سنة النشر",
    centralQuestion: "السؤال المركزي",
    reading: "طريقة القراءة",
    readingBody:
      "ابدأ من السؤال، ثم تتبّع الفكرة في سياقها، وبعدها انظر إلى ما يثبته الدليل وما يبقى في نطاق التأويل.",
    feature: "مدخل المقال",
    explore: "مسارات المقال",
    exploreIntro: "محاور تقودك من السؤال الأول إلى خلاصة المقال ومصادره.",
    startTitle: "ابدأ من السؤال، لا من النتيجة",
    startLabel: "انتقل إلى القراءة ↓",
    endEyebrow: "APORIA · خاتمة",
    endTitle: "الفهم يبدأ بالفصل بين المفاهيم",
    endBody: "حين تتضح حدود كل فكرة، يصبح الطريق إلى معناها أهدأ وأدق.",
    endLabel: "العودة إلى الأعلى ↑",
    principles: [
      ["السؤال", "ما الذي يحاول المقال فهمه قبل أن يصل إلى أي نتيجة؟"],
      ["السياق", "كيف ظهرت الفكرة، وكيف انتقلت بين المدارس والتجارب؟"],
      ["الدليل", "ما الذي يمكن قياسه أو توثيقه، وما الذي لم يُختبر؟"],
      ["التأويل", "أين ينتهي الوصف، وأين يبدأ المعنى الرمزي أو الروحي؟"],
    ],
  },
  en: {
    researchNote: "APORIA · RESEARCH NOTE",
    sections: "EDITORIAL SECTIONS",
    minutes: "MINUTES TO READ",
    words: "WORDS",
    year: "YEAR",
    centralQuestion: "THE CENTRAL QUESTION",
    reading: "How to read this article",
    readingBody:
      "Start with the question, follow the idea through its context, then separate what the evidence establishes from what remains interpretation.",
    feature: "ARTICLE ENTRY",
    explore: "Explore the article",
    exploreIntro: "Six entry points, from the opening question to the conclusion and sources.",
    startTitle: "Start with the question, not the conclusion",
    startLabel: "Start reading ↓",
    endEyebrow: "APORIA · CONCLUSION",
    endTitle: "Clarity begins by separating concepts",
    endBody:
      "When the boundary of each idea becomes clear, its meaning can be approached with greater precision.",
    endLabel: "Back to top ↑",
    principles: [
      ["The question", "What is the article trying to understand before it reaches a conclusion?"],
      ["Context", "Where did the idea originate, and how did it move between traditions?"],
      ["Evidence", "What can be measured or documented, and what remains untested?"],
      ["Interpretation", "Where does description end and symbolic or spiritual meaning begin?"],
    ],
  },
} as const;

export interface ArticleLayoutContext {
  categoryName?: string | undefined;
  seriesName?: string | undefined;
}

/**
 * Merge stored overrides with values derived from the article itself. This is
 * what makes older articles adopt the new template immediately, without an
 * editor having to re-enter their title, summary or section map.
 */
export function resolveArticleLayout(
  article: Pick<
    Article,
    "title" | "standfirst" | "lang" | "published_at" | "created_at" | "body_json"
  >,
  locale: Locale,
  context: ArticleLayoutContext = {},
): ArticleLayout {
  const stored = extractArticleLayout(article.body_json);
  const { sections, toc } = prepareArticleSections(article.body_json);
  const titledSections = sections.filter((section) => section.title);
  const split = splitTitle(article.title);
  const t = copy[locale];
  const words = countWords(plainText(stripArticleLayout(article.body_json)));
  const year = new Date(article.published_at ?? article.created_at).getFullYear();
  const firstExcerpt = titledSections[0]?.excerpt || excerpt(article.standfirst);

  const derivedStats: ArticleLayoutStat[] = [
    { value: String(Math.max(1, titledSections.length)).padStart(2, "0"), label: t.sections },
    {
      value: String(readingMinutes(article.body_json, article.lang)).padStart(2, "0"),
      label: t.minutes,
    },
    { value: new Intl.NumberFormat("en-US").format(words), label: t.words },
    { value: Number.isFinite(year) ? String(year) : "—", label: t.year },
  ];

  const derivedPrinciples = Array.from({ length: 4 }, (_, index) => {
    const section = titledSections[index];
    if (section) return { title: section.title, body: section.excerpt || article.standfirst };
    const fallback = t.principles[index];
    return { title: fallback?.[0] ?? "", body: fallback?.[1] ?? "" };
  });

  const topicCandidates = toc.length
    ? toc
    : titledSections.map((section) => ({ id: section.id, text: section.title, level: 2 as const }));
  const derivedTopics = Array.from({ length: 6 }, (_, index) => {
    const item = topicCandidates[index];
    if (item) {
      const section = titledSections.find((candidate) => candidate.id === item.id);
      return {
        title: item.text,
        body: section?.excerpt || excerpt(article.standfirst),
        target: item.id,
      };
    }
    const fallback = t.principles[index % t.principles.length];
    return { title: fallback?.[0] ?? "", body: fallback?.[1] ?? "", target: "article" };
  });

  return {
    ...stored,
    heroEyebrow:
      stored.heroEyebrow ||
      [context.categoryName, context.seriesName].filter(Boolean).join(" · ") ||
      t.researchNote,
    heroTitle: stored.heroTitle || split.title,
    heroSubtitle: stored.heroSubtitle || split.subtitle,
    heroMark: stored.heroMark || `APORIA / ${Number.isFinite(year) ? year : ""}`.trim(),
    stats: stored.stats.map((stat, index) => ({
      value: stat.value || derivedStats[index]?.value || "",
      label: stat.label || derivedStats[index]?.label || "",
    })),
    introEyebrow: stored.introEyebrow || t.centralQuestion,
    introTitle: stored.introTitle || titledSections[0]?.title || article.title,
    introBody: stored.introBody || article.standfirst || firstExcerpt,
    sideTitle: stored.sideTitle || t.reading,
    sideBody: stored.sideBody || t.readingBody,
    principles: stored.principles.map((card, index) => ({
      title: card.title || derivedPrinciples[index]?.title || "",
      body: card.body || derivedPrinciples[index]?.body || "",
    })),
    featureEyebrow: stored.featureEyebrow || t.feature,
    featureTitle:
      stored.featureTitle || split.subtitle || titledSections[0]?.title || article.title,
    featureBody: stored.featureBody || firstExcerpt || article.standfirst,
    topicsEyebrow:
      stored.topicsEyebrow || (locale === "ar" ? "استكشف المقال" : "EXPLORE THE STUDY"),
    topicsTitle: stored.topicsTitle || t.explore,
    topicsIntro: stored.topicsIntro || t.exploreIntro,
    topics: stored.topics.map((topic, index) => ({
      title: topic.title || derivedTopics[index]?.title || "",
      body: topic.body || derivedTopics[index]?.body || "",
      target: topic.target || derivedTopics[index]?.target || "article",
    })),
    startTitle: stored.startTitle || t.startTitle,
    startLabel: stored.startLabel || t.startLabel,
    endEyebrow: stored.endEyebrow || t.endEyebrow,
    endTitle: stored.endTitle || t.endTitle,
    endBody: stored.endBody || t.endBody,
    endLabel: stored.endLabel || t.endLabel,
  };
}

/** A complete editable skeleton matching the reference article's order. */
export function articleTemplateDoc(locale: Locale): RichDoc {
  const ar = locale === "ar";
  const paragraph = (textValue: string, variant?: string): RichNode => ({
    type: "paragraph",
    ...(variant ? { attrs: { variant } } : {}),
    content: [{ type: "text", text: textValue }],
  });
  const heading = (level: number, textValue: string): RichNode => ({
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text: textValue }],
  });

  return {
    type: "doc",
    content: [
      articleLayoutNode(),
      heading(2, ar ? "قبل أن نبدأ: ما السؤال؟" : "Before we begin: what is the question?"),
      paragraph(
        ar
          ? "اكتب هنا مقدمة المقال والسؤال المركزي الذي سيقود القراءة كلها."
          : "Write the introduction and the central question that will guide the whole article.",
        "lead",
      ),
      {
        type: "aporiaCallout",
        attrs: { kind: "definition" },
        content: [
          paragraph(ar ? "الفكرة المحورية" : "Central idea"),
          paragraph(
            ar
              ? "ضع هنا التعريف أو الفكرة التي يجب أن تبقى واضحة طوال المقال."
              : "Place the definition or idea that should remain clear throughout the article.",
          ),
        ],
      },
      heading(2, ar ? "المحور الأول" : "First theme"),
      paragraph(
        ar
          ? "اشرح الفكرة الأولى، ثم أضف العناوين الفرعية والاقتباسات والصور والبطاقات من شريط مكونات القالب."
          : "Explain the first theme, then add subheadings, quotes, images and cards from the template toolbar.",
      ),
      heading(2, ar ? "المحور الثاني" : "Second theme"),
      paragraph(
        ar
          ? "تابع بناء المقال هنا. كل عنوان رئيسي جديد يظهر تلقائيًا في فهرس المقال وبطاقات المسارات."
          : "Continue the article here. Every new main heading appears automatically in the contents and topic cards.",
      ),
      heading(2, ar ? "الخلاصة" : "Conclusion"),
      paragraph(
        ar
          ? "اختم بما أصبح واضحًا، وبما يبقى مفتوحًا للسؤال."
          : "Close with what has become clear and what remains open to question.",
      ),
      heading(2, ar ? "المصادر" : "Sources"),
      {
        type: "orderedList",
        attrs: { variant: "sources" },
        content: [
          {
            type: "listItem",
            content: [paragraph(ar ? "المصدر الأول" : "First source")],
          },
        ],
      },
    ],
  };
}
