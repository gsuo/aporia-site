import type { Locale } from "@/lib/domain/types";
export const settingFields = [
  "hero_video_url",
  "explore_video_url",
  "title_en",
  "title_ar",
  "tagline_en",
  "tagline_ar",
  "footer_en",
  "footer_ar",
] as const;
const labels: Record<string, [string, string]> = {
  hero_video_url: ["Opening cinematic video", "فيديو الافتتاح السينمائي"],
  explore_video_url: ["Explore video", "فيديو قسم الاستكشاف"],
  title_en: ["Opening title (English)", "عنوان الافتتاح بالإنجليزية"],
  title_ar: ["Opening title (Arabic)", "عنوان الافتتاح بالعربية"],
  tagline_en: ["Opening subtitle (English)", "النص تحت العنوان بالإنجليزية"],
  tagline_ar: ["Opening subtitle (Arabic)", "النص تحت العنوان بالعربية"],
  footer_en: ["Footer text (English)", "نص أسفل الموقع بالإنجليزية"],
  footer_ar: ["Footer text (Arabic)", "نص أسفل الموقع بالعربية"],
};
const explanations: Record<string, [string, string]> = {
  hero_video_url: [
    "Video behind the opening title on wide screens. Leave empty to keep the original cinematic video; phones retain the mountain artwork.",
    "الفيديو خلف عنوان الافتتاح على الشاشات العريضة. اتركه فارغًا للإبقاء على الفيديو الأصلي؛ تبقى لوحة الجبال على الهاتف.",
  ],
  explore_video_url: [
    "Looping background of the Explore section on the homepage. Leave empty to keep the original video.",
    "خلفية متكررة لقسم الاستكشاف في الصفحة الرئيسية. اتركه فارغًا للإبقاء على الفيديو الأصلي.",
  ],
  title_en: [
    "Large opening title on the English homepage. Empty restores the original title.",
    "العنوان الكبير في افتتاح الصفحة الإنجليزية. تركه فارغًا يعيد العنوان الأصلي.",
  ],
  title_ar: [
    "Large opening title on the Arabic homepage. Empty restores the original title.",
    "العنوان الكبير في افتتاح الصفحة العربية. تركه فارغًا يعيد العنوان الأصلي.",
  ],
  tagline_en: [
    "Text beneath the opening title on the English homepage.",
    "النص الذي يظهر تحت عنوان الافتتاح في الصفحة الإنجليزية.",
  ],
  tagline_ar: [
    "Text beneath the opening title on the Arabic homepage.",
    "النص الذي يظهر تحت عنوان الافتتاح في الصفحة العربية.",
  ],
  footer_en: [
    "Text at the bottom of every English reader page. Empty keeps the copyright notice.",
    "نص أسفل كل صفحة إنجليزية للقراء. تركه فارغًا يبقي عبارة حقوق النشر.",
  ],
  footer_ar: [
    "Text at the bottom of every Arabic reader page. Empty keeps the copyright notice.",
    "نص أسفل كل صفحة عربية للقراء. تركه فارغًا يبقي عبارة حقوق النشر.",
  ],
  default_language: [
    "Language used on a first visit to the root address. Returning visitors keep their last language.",
    "لغة فتح الموقع لأول زيارة للرابط الرئيسي. يبقى اختيار الزائر السابق محفوظًا عند عودته.",
  ],
  slug: [
    "The readable part of the public link. Changing it changes the article address.",
    "الجزء المقروء من رابط الصفحة للجمهور. تغييره يغيّر عنوان المقال.",
  ],
  status: [
    "Draft is private. Published is visible to readers once its publication date arrives.",
    "المسودة لا تظهر للجمهور. المنشور يظهر للقراء عندما يحين تاريخ نشره.",
  ],
  published_at: [
    "A future date schedules publication. An empty date is set automatically when published.",
    "التاريخ المستقبلي يؤجّل ظهور المحتوى حتى موعده. عند النشر دون تاريخ يُحدَّد الموعد تلقائيًا.",
  ],
  featured: [
    "Shown in the featured area near the top of the homepage after publication.",
    "يظهر في قسم المقال المميز قرب أعلى الصفحة الرئيسية بعد النشر.",
  ],
  category: [
    "Groups related writing on public category pages.",
    "يجمع النصوص المرتبطة في صفحات الفئات التي يراها الجمهور.",
  ],
  series: [
    "Groups articles into an ordered reading series with previous and next links.",
    "يجمع المقالات في سلسلة مرتبة مع روابط للجزء السابق والتالي.",
  ],
  series_order: [
    "Position of this article inside its series, starting at 1.",
    "ترتيب المقال داخل السلسلة، ويبدأ من 1.",
  ],
  sort_order: [
    "Lower numbers appear first in the public lists.",
    "الأرقام الأصغر تظهر أولًا في القوائم العامة.",
  ],
  standfirst: [
    "Short introduction beneath the article title and in article lists.",
    "مقدمة مختصرة تظهر تحت عنوان المقال وفي قوائم المقالات.",
  ],
  cover: [
    "Upload an image from your device. It appears on article cards and above the article, or as the book cover after publication.",
    "ارفع صورة من جهازك. تظهر على بطاقة المقال وأعلى صفحته، أو كغلاف للكتاب بعد النشر.",
  ],
  cover_alt: [
    "Description read aloud by assistive tools if the image cannot be seen.",
    "وصف يُقرأ عبر أدوات المساعدة عند تعذر رؤية صورة الغلاف.",
  ],
};
export function settingLabel(key: string, locale: Locale) {
  return labels[key]?.[locale === "ar" ? 1 : 0] ?? key;
}
export function fieldHelp(key: string, locale: Locale) {
  return explanations[key]?.[locale === "ar" ? 1 : 0];
}
