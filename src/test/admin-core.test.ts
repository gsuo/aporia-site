import { describe, expect, it } from "vitest";
import { coverUpdate, newRecord, recordPayload } from "@/lib/domain/admin-record";
import { defaultLocale, settingText } from "@/lib/domain/settings";
describe("isolated admin core", () => {
  it("creates real drafts without publishing them", () => {
    const article = newRecord("articles", "ar", "record-id", "slug-id");
    expect(article["status"]).toBe("draft");
    expect(article["published_at"]).toBeNull();
    expect(article["is_placeholder"]).toBe(false);
    expect(article["lang"]).toBe("ar");
  });
  it("keeps both cover references in one update", () =>
    expect(coverUpdate("cover.jpg", "https://example.org/cover.jpg")).toEqual({
      cover_path: "cover.jpg",
      cover_url: "https://example.org/cover.jpg",
    }));
  it("removes generated fields without changing the original", () => {
    const record = { id: "id", title: "Title", search: "generated", created_at: "date" };
    expect(recordPayload(record)).toEqual({ id: "id", title: "Title" });
    expect(record.search).toBe("generated");
  });
  it("retains original media when a setting is cleared", () =>
    expect(settingText({ hero_video_url: " " }, "hero_video_url", "/original.mp4")).toBe(
      "/original.mp4",
    ));
  it("applies the selected first-visit language", () => {
    expect(defaultLocale({ default_language: "ar" })).toBe("ar");
    expect(defaultLocale({ default_language: "en" })).toBe("en");
  });
});
