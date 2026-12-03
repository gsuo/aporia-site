import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  articleTemplateDoc,
  emptyArticleLayout,
  extractArticleLayout,
  prepareArticleSections,
  resolveArticleLayout,
  stripArticleLayout,
  withArticleLayout,
  type ArticleLayout,
} from "@/lib/domain/article-layout";
import { plainText } from "@/lib/domain/richtext";
import type { Article, Locale, RichDoc, RichNode } from "@/lib/domain/types";

interface ArticleLayoutEditorProps {
  article: Pick<Article, "title" | "standfirst" | "lang" | "published_at" | "created_at">;
  doc: RichDoc;
  locale: Locale;
  categoryName?: string | undefined;
  seriesName?: string | undefined;
  onChange: (doc: RichDoc) => void;
}

type TextField = {
  [Key in keyof ArticleLayout]: ArticleLayout[Key] extends string ? Key : never;
}[keyof ArticleLayout];

export function ArticleLayoutEditor({
  article,
  doc,
  locale,
  categoryName,
  seriesName,
  onChange,
}: ArticleLayoutEditorProps) {
  const ar = locale === "ar";
  const layout = useMemo(() => extractArticleLayout(doc), [doc]);
  const resolved = useMemo(
    () =>
      resolveArticleLayout({ ...article, body_json: doc }, article.lang, {
        categoryName,
        seriesName,
      }),
    [article, doc, categoryName, seriesName],
  );
  const toc = useMemo(() => prepareArticleSections(doc).toc, [doc]);
  const hasMedia = (nodes: RichNode[] | undefined): boolean =>
    (nodes ?? []).some(
      (node) => node.type === "image" || node.type === "video" || hasMedia(node.content),
    );
  const bodyIsEmpty =
    plainText(stripArticleLayout(doc)).trim().length === 0 &&
    !hasMedia(stripArticleLayout(doc).content);

  const update = (next: ArticleLayout) => onChange(withArticleLayout(doc, next));
  const setText = (key: TextField, value: string) => update({ ...layout, [key]: value });

  const textInput = (
    key: TextField,
    label: string,
    options: { area?: boolean; placeholder?: string } = {},
  ) => (
    <div className="f" key={key}>
      <label htmlFor={`layout-${key}`}>{label}</label>
      {options.area ? (
        <textarea
          id={`layout-${key}`}
          className="in"
          value={layout[key]}
          placeholder={options.placeholder ?? resolved[key]}
          onChange={(event) => setText(key, event.target.value)}
        />
      ) : (
        <input
          id={`layout-${key}`}
          className="in"
          value={layout[key]}
          placeholder={options.placeholder ?? resolved[key]}
          onChange={(event) => setText(key, event.target.value)}
        />
      )}
    </div>
  );

  const insertSkeleton = () => {
    if (
      !bodyIsEmpty &&
      !confirm(
        ar
          ? "سيُستبدل نص المقال الحالي بهيكل القالب. هل تريد المتابعة؟"
          : "The current article body will be replaced by the template skeleton. Continue?",
      )
    )
      return;
    onChange(withArticleLayout(articleTemplateDoc(article.lang), layout));
  };

  const resetLayout = () => {
    if (
      !confirm(
        ar
          ? "حذف تخصيصات القالب والعودة إلى القيم التلقائية؟"
          : "Remove template overrides and return to automatic values?",
      )
    )
      return;
    update(emptyArticleLayout());
  };

  return (
    <section
      className="article-layout-editor"
      lang={article.lang}
      dir={article.lang === "ar" ? "rtl" : "ltr"}
    >
      <div className="layout-editor-head">
        <div>
          <h2 className="sec-t">{ar ? "قالب عرض المقال" : "Article display template"}</h2>
          <p>
            {ar
              ? "اترك الحقل فارغًا لاستخدام القيمة التلقائية الظاهرة داخله، أو اكتب قيمة خاصة بهذا المقال."
              : "Leave a field blank to use the automatic value shown inside it, or enter a value for this article only."}
          </p>
        </div>
        <div className="layout-editor-actions">
          <Button variant="editorial" size="editorial" className="btn" onClick={insertSkeleton}>
            {bodyIsEmpty
              ? ar
                ? "إدراج هيكل المقال"
                : "Insert article skeleton"
              : ar
                ? "استبدال النص بالهيكل"
                : "Replace body with skeleton"}
          </Button>
          <Button variant="editorial" size="editorial" className="btn ghost" onClick={resetLayout}>
            {ar ? "إعادة القيم التلقائية" : "Reset automatic values"}
          </Button>
        </div>
      </div>

      <details className="layout-group" open>
        <summary>{ar ? "الواجهة والعنوان" : "Hero and title"}</summary>
        <div className="layout-fields">
          <div className="grid2">
            {textInput("heroEyebrow", ar ? "السطر العلوي" : "Eyebrow")}
            {textInput("heroMark", ar ? "العلامة العلوية" : "Top mark")}
          </div>
          {textInput("heroTitle", ar ? "العنوان الرئيسي في الواجهة" : "Hero title")}
          {textInput("heroSubtitle", ar ? "العنوان الفرعي" : "Hero subtitle")}
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "شريط الأرقام الأربعة" : "Four-stat strip"}</summary>
        <div className="layout-fields">
          {layout.stats.map((stat, index) => (
            <div className="grid2" key={index}>
              <div className="f">
                <label>{`${ar ? "القيمة" : "Value"} ${index + 1}`}</label>
                <input
                  className="in"
                  value={stat.value}
                  placeholder={resolved.stats[index]?.value}
                  onChange={(event) =>
                    update({
                      ...layout,
                      stats: layout.stats.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, value: event.target.value } : item,
                      ),
                    })
                  }
                />
              </div>
              <div className="f">
                <label>{`${ar ? "الوصف" : "Label"} ${index + 1}`}</label>
                <input
                  className="in"
                  value={stat.label}
                  placeholder={resolved.stats[index]?.label}
                  onChange={(event) =>
                    update({
                      ...layout,
                      stats: layout.stats.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, label: event.target.value } : item,
                      ),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "المقدمة والملاحظة الجانبية" : "Introduction and side note"}</summary>
        <div className="layout-fields">
          {textInput("introEyebrow", ar ? "السطر العلوي للمقدمة" : "Introduction eyebrow")}
          {textInput("introTitle", ar ? "عنوان المقدمة" : "Introduction title")}
          {textInput("introBody", ar ? "نص المقدمة" : "Introduction body", { area: true })}
          <div className="grid2">
            {textInput("sideTitle", ar ? "عنوان الملاحظة الجانبية" : "Side-note title")}
            {textInput("sideBody", ar ? "نص الملاحظة الجانبية" : "Side-note body", {
              area: true,
            })}
          </div>
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "البطاقات الأربع" : "Four principle cards"}</summary>
        <div className="layout-fields">
          {layout.principles.map((card, index) => (
            <div className="layout-card-fields" key={index}>
              <strong>{`${ar ? "البطاقة" : "Card"} ${index + 1}`}</strong>
              <div className="f">
                <label>{ar ? "العنوان" : "Title"}</label>
                <input
                  className="in"
                  value={card.title}
                  placeholder={resolved.principles[index]?.title}
                  onChange={(event) =>
                    update({
                      ...layout,
                      principles: layout.principles.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, title: event.target.value } : item,
                      ),
                    })
                  }
                />
              </div>
              <div className="f">
                <label>{ar ? "النص" : "Body"}</label>
                <textarea
                  className="in"
                  value={card.body}
                  placeholder={resolved.principles[index]?.body}
                  onChange={(event) =>
                    update({
                      ...layout,
                      principles: layout.principles.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, body: event.target.value } : item,
                      ),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "بطاقة المدخل والصورة" : "Feature card and image"}</summary>
        <div className="layout-fields">
          {textInput("featureEyebrow", ar ? "السطر العلوي" : "Eyebrow")}
          {textInput("featureTitle", ar ? "عنوان بطاقة المدخل" : "Feature title")}
          {textInput("featureBody", ar ? "نص بطاقة المدخل" : "Feature body", { area: true })}
          {textInput("featureImageUrl", ar ? "رابط صورة المدخل" : "Feature image URL", {
            placeholder: ar
              ? "تُستخدم زخرفة APORIA تلقائيًا"
              : "APORIA artwork is used automatically",
          })}
          {textInput("featureImageAlt", ar ? "وصف صورة المدخل" : "Feature image description")}
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "مسارات المقال الستة" : "Six article paths"}</summary>
        <div className="layout-fields">
          {textInput("topicsEyebrow", ar ? "السطر العلوي" : "Eyebrow")}
          {textInput("topicsTitle", ar ? "عنوان المسارات" : "Paths title")}
          {textInput("topicsIntro", ar ? "مقدمة المسارات" : "Paths introduction", { area: true })}
          {layout.topics.map((topic, index) => {
            const knownTarget =
              !topic.target ||
              topic.target === "article" ||
              toc.some((item) => item.id === topic.target);
            return (
              <div className="layout-card-fields" key={index}>
                <strong>{`${ar ? "المسار" : "Path"} ${index + 1}`}</strong>
                <div className="f">
                  <label>{ar ? "العنوان" : "Title"}</label>
                  <input
                    className="in"
                    value={topic.title}
                    placeholder={resolved.topics[index]?.title}
                    onChange={(event) =>
                      update({
                        ...layout,
                        topics: layout.topics.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, title: event.target.value } : item,
                        ),
                      })
                    }
                  />
                </div>
                <div className="f">
                  <label>{ar ? "النص" : "Body"}</label>
                  <textarea
                    className="in"
                    value={topic.body}
                    placeholder={resolved.topics[index]?.body}
                    onChange={(event) =>
                      update({
                        ...layout,
                        topics: layout.topics.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, body: event.target.value } : item,
                        ),
                      })
                    }
                  />
                </div>
                <div className="f">
                  <label>{ar ? "ينتقل إلى" : "Links to"}</label>
                  <select
                    className="in"
                    value={topic.target}
                    onChange={(event) =>
                      update({
                        ...layout,
                        topics: layout.topics.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, target: event.target.value } : item,
                        ),
                      })
                    }
                  >
                    <option value="">
                      {ar ? "تلقائي" : "Automatic"} · {resolved.topics[index]?.title}
                    </option>
                    <option value="article">{ar ? "بداية المقال" : "Start of article"}</option>
                    {toc.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.level === 3 ? "— " : ""}
                        {item.text}
                      </option>
                    ))}
                    {!knownTarget && <option value={topic.target}>{topic.target}</option>}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </details>

      <details className="layout-group">
        <summary>{ar ? "بداية القراءة والخاتمة" : "Reading start and ending"}</summary>
        <div className="layout-fields">
          <div className="grid2">
            {textInput("startTitle", ar ? "عنوان بداية القراءة" : "Reading-start title")}
            {textInput("startLabel", ar ? "نص زر البداية" : "Start button label")}
          </div>
          {textInput("endEyebrow", ar ? "السطر العلوي للخاتمة" : "Ending eyebrow")}
          {textInput("endTitle", ar ? "عنوان الخاتمة" : "Ending title")}
          {textInput("endBody", ar ? "نص الخاتمة" : "Ending body", { area: true })}
          {textInput("endLabel", ar ? "نص زر الخاتمة" : "Ending button label")}
        </div>
      </details>
    </section>
  );
}
