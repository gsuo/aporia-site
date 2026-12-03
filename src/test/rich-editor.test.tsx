import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RichEditor } from "@/components/admin/rich-editor";
import { articleTemplateDoc } from "@/lib/domain/article-layout";
import type { RichDoc, RichNode } from "@/lib/domain/types";

function collectTypes(nodes: RichNode[] | undefined, out = new Set<string>()): Set<string> {
  for (const node of nodes ?? []) {
    out.add(node.type);
    collectTypes(node.content, out);
  }
  return out;
}

describe("article template rich editor", () => {
  it("inserts every major template block into a valid document", async () => {
    const prompt = vi
      .fn()
      .mockReturnValueOnce("مصدر الاقتباس")
      .mockReturnValueOnce("كتب للقراءة")
      .mockReturnValueOnce("مقدمة المعرض");
    vi.stubGlobal("prompt", prompt);
    let latest: RichDoc = articleTemplateDoc("ar");

    const { container } = render(
      <RichEditor
        doc={latest}
        locale="ar"
        preview={false}
        articleTemplate
        onChange={(doc) => {
          latest = doc;
        }}
      />,
    );

    await waitFor(() => expect(container.querySelector(".rt")).not.toBeNull());
    for (const label of [
      "تعريف",
      "تنبيه",
      "تحذير",
      "اقتباس بمصدر",
      "خط زمني",
      "لوحتان",
      "بطاقات دليل",
      "مقارنة",
      "معجم",
      "مصادر",
      "جدول",
      "معرض كتب",
    ]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
    }

    await waitFor(() => {
      const types = collectTypes(latest.content);
      expect(types.has("articleLayout")).toBe(true);
      expect(types.has("aporiaCallout")).toBe(true);
      expect(types.has("aporiaTimeline")).toBe(true);
      expect(types.has("aporiaTwo")).toBe(true);
      expect(types.has("aporiaEvidenceGrid")).toBe(true);
      expect(types.has("aporiaComparison")).toBe(true);
      expect(types.has("aporiaGlossary")).toBe(true);
      expect(types.has("aporiaTable")).toBe(true);
      expect(types.has("aporiaBookGallery")).toBe(true);
      expect(types.has("aporiaBookCard")).toBe(true);
    });
    vi.unstubAllGlobals();
  });
});
