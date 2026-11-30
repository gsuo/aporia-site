import type { Locale } from "./types";
export function settingText(
  settings: Record<string, unknown> | undefined,
  key: string,
  fallback: string,
) {
  const value = settings?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}
export function defaultLocale(settings: Record<string, unknown> | undefined): Locale {
  return settings?.["default_language"] === "ar" ? "ar" : "en";
}
