import { describe, expect, it } from "vitest";
import {
  articleTemplateDoc,
  emptyArticleLayout,
  extractArticleLayout,
  normalizeArticleLayout,
  prepareArticleSections,
  resolveArticleLayout,
  stripArticleLayout,
  withArticleLayout,
} from "@/lib/domain/article-layout";
import { prepareDoc } from "@/lib/domain/richtext";
import type { RichDoc } from "@/lib/domain/types";

const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const heading = (level: number, text: string) => ({
  type: "heading",
  attrs: { level },
  content: [{ type: "text", text }],
});

describe("article layout", () => {
  it("normalizes fixed-size layout collections and drops invalid values", () => {
    const layout = normalizeArticleLayout({
      heroTitle: "Title",
      stats: [
        { value: "03", label: "Claims" },
        { value: 4, label: null },
      ],
      principles: [{ title: "One", body: "Body" }],
      topics: [{ title: "Topic", body: "Body", target: "section" }],
    });

    expect(layout.heroTitle).toBe("Title");
    expect(layout.stats).toHaveLength(4);
    expect(layout.stats[1]).toEqual({ value: "", label: "" });
    expect(layout.principles).toHaveLength(4);
    expect(layout.topics).toHaveLength(6);
  });

  it("stores, extracts and strips layout front-matter inside body_json", () => {
    const layout = { ...emptyArticleLayout(), heroTitle: "Custom title" };
    const doc = withArticleLayout({ type: "doc", content: [paragraph("Body")] }, layout);

    expect(doc.content?.[0]?.type).toBe("articleLayout");
    expect(extractArticleLayout(doc).heroTitle).toBe("Custom title");
    expect(stripArticleLayout(doc).content).toEqual([paragraph("Body")]);
  });

  it("splits top-level sections and derives excerpts", () => {
    const doc: RichDoc = {
      type: "doc",
      content: [
        paragraph("Opening"),
        heading(2, "First"),
        paragraph("First excerpt"),
        heading(3, "Nested heading"),
        heading(2, "Second"),
        paragraph("Second excerpt"),
      ],
    };
    const prepared = prepareArticleSections(doc);

    expect(prepared.sections.map((section) => section.title)).toEqual(["", "First", "Second"]);
    expect(prepared.sections[1]?.excerpt).toBe("First excerpt");
    expect(prepared.toc.map((item) => item.text)).toEqual(["First", "Nested heading", "Second"]);
  });

  it("keeps headings inside custom blocks out of the table of contents", () => {
    const prepared = prepareDoc({
      type: "doc",
      content: [
        heading(2, "Article section"),
        {
          type: "aporiaEvidenceGrid",
          content: [
            {
              type: "aporiaEvidenceCard",
              content: [heading(3, "Card heading"), paragraph("Card body")],
            },
          ],
        },
      ],
    });

    expect(prepared.toc.map((item) => item.text)).toEqual(["Article section"]);
  });

  it("derives hero, stats, principles and topics for an older article", () => {
    const body: RichDoc = {
      type: "doc",
      content: [
        heading(2, "السؤال"),
        paragraph("مقدمة المقال"),
        heading(2, "الدليل"),
        paragraph("شرح الدليل"),
      ],
    };
    const layout = resolveArticleLayout(
      {
        title: "اللفافة — بين العلم والادعاءات",
        standfirst: "ملخص المقال",
        lang: "ar",
        published_at: "2026-12-03T00:00:00.000Z",
        created_at: "2026-12-03T00:00:00.000Z",
        body_json: body,
      },
      "ar",
      { categoryName: "بحث" },
    );

    expect(layout.heroEyebrow).toBe("بحث");
    expect(layout.heroTitle).toBe("اللفافة");
    expect(layout.heroSubtitle).toBe("بين العلم والادعاءات");
    expect(layout.stats).toHaveLength(4);
    expect(layout.stats[0]?.value).toBe("02");
    expect(layout.principles[0]?.title).toBe("السؤال");
    expect(layout.featureTitle).toBe("بين العلم والادعاءات");
    expect(layout.topics).toHaveLength(6);
    expect(layout.topics[0]?.target).toBe("السؤال");
  });

  it("creates a complete editable article skeleton", () => {
    const doc = articleTemplateDoc("ar");
    const types = doc.content?.map((node) => node.type);

    expect(types?.[0]).toBe("articleLayout");
    expect(types).toContain("aporiaCallout");
    expect(types?.at(-1)).toBe("orderedList");
    expect(doc.content?.at(-1)?.attrs?.variant).toBe("sources");
    expect(prepareArticleSections(doc).sections).toHaveLength(5);
  });
});
