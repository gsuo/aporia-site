import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  FileText,
  Home,
  Layers,
  Settings,
  Tags,
  MessageSquare,
  Orbit,
  Image,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Save,
  Eye,
  ArrowLeft,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  adminAllowed,
  adminRows,
  contentTables,
  deleteRecords,
  saveRecord,
  uploadFile,
  type ContentRecord,
  type ContentTable,
} from "@/lib/data/admin";
import { adminText } from "@/lib/i18n/admin";
import { slugify } from "@/lib/domain/slug";
import { readingMinutes } from "@/lib/domain/richtext";
import { EMPTY_DOC, type Article, type Locale, type RichDoc } from "@/lib/domain/types";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
const RichEditor = lazy(() =>
  import("./rich-editor").then((module) => ({ default: module.RichEditor })),
);

import {
  newRecord,
  recordString as str,
  recordTitle as titleOf,
  coverUpdate,
} from "@/lib/domain/admin-record";
import { SiteSettings } from "./site-settings";
import { CoverUpload } from "./cover-upload";
import { FieldHelp } from "./field-help";
import { ArticleLayoutEditor } from "./article-layout-editor";
import { ArticleTemplate } from "@/components/site/article-template";

const icons = {
  overview: Home,
  articles: FileText,
  thoughts: MessageSquare,
  practices: Orbit,
  books: BookOpen,
  categories: Tags,
  series: Layers,
  media: Image,
  settings: Settings,
};
type Section = keyof typeof icons;
export function AdminPanel() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const routeNavigate = useNavigate();
  const [locale, setLocale] = useState<Locale>("en");
  const t = adminText[locale];
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [section, setSection] = useState<Section>("overview");
  const [rows, setRows] = useState<Partial<Record<ContentTable, ContentRecord[]>>>({});
  const [selected, setSelected] = useState<ContentRecord | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [files, setFiles] = useState<{ name: string; bucket: "media" | "pdfs" }[]>([]);
  const [settings, setSettings] = useState<Record<string, Json | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewCoverUrl, setPreviewCoverUrl] = useState("");
  const dirty = useRef(false);
  const current = useRef<ContentRecord | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const load = useCallback(async () => {
    try {
      const results = await Promise.all(
        contentTables.map(async (table) => [table, await adminRows(table)] as const),
      );
      setRows(Object.fromEntries(results));
      const result = await supabase
        .from("site_settings")
        .select("settings")
        .eq("id", 1)
        .maybeSingle();
      if (
        result.data?.settings &&
        typeof result.data.settings === "object" &&
        !Array.isArray(result.data.settings)
      )
        setSettings(result.data.settings);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t.error);
    }
  }, [t.error]);
  useEffect(() => {
    setLocale(localStorage.getItem("aporia-locale") === "ar" ? "ar" : "en");
    void adminAllowed()
      .then(setAllowed)
      .catch(() => setAllowed(false));
  }, []);
  useEffect(() => {
    const coverPath = selected ? str(selected, "cover_path") : "";
    setPreviewCoverUrl("");
    if (!coverPath) return;
    let cancelled = false;
    void supabase.storage
      .from("media")
      .createSignedUrl(coverPath, 3600)
      .then(({ data }) => {
        if (!cancelled && data?.signedUrl) setPreviewCoverUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [selected?.id, selected?.["cover_path"]]);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event === "SIGNED_OUT") {
        if (timer.current) clearTimeout(timer.current);
        dirty.current = false;
        current.current = null;
        setSelected(null);
        setRows({});
        setSettings({});
        setAllowed(false);
      } else {
        void adminAllowed()
          .then(setAllowed)
          .catch(() => setAllowed(false));
        void queryClient.invalidateQueries();
      }
    });
    return () => {
      data.subscription.unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router, queryClient]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);
  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, []);
  const persist = async (record: ContentRecord, table: ContentTable) => {
    setStatus(t.saving);
    try {
      const old = rows[table]?.find((r) => r.id === record.id);
      const result = await saveRecord(table, record);
      dirty.current = false;
      setStatus(t.saved);
      current.current = result;
      setRows((r) => ({
        ...r,
        [table]: [result, ...(r[table] ?? []).filter((x) => x.id !== result.id)],
      }));
      if (table === "articles" && str(old ?? record, "series") !== str(record, "series")) {
        for (const slug of [str(old ?? record, "series"), str(record, "series")].filter(Boolean)) {
          const parts = (await adminRows("articles"))
            .filter((a) => str(a, "series") === slug)
            .sort((a, b) => Number(a["series_order"]) - Number(b["series_order"]));
          await Promise.all(
            parts.map((a, i) => saveRecord("articles", { ...a, series_order: i + 1 })),
          );
        }
        void load();
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : t.error);
    }
  };
  const changeMany = (values: Record<string, Json>) => {
    if (!selected || !contentTables.includes(section as ContentTable)) return;
    const record = { ...(current.current ?? selected), ...values };
    if (values["title"] && !str(record, "slug")) record["slug"] = slugify(String(values["title"]));
    current.current = record;
    setSelected(record);
    dirty.current = true;
    setStatus(t.saving);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void persist(record, section as ContentTable), 1500);
  };
  const change = (key: string, value: Json) => changeMany({ [key]: value });
  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    if (dirty.current && current.current && contentTables.includes(section as ContentTable))
      await persist(current.current, section as ContentTable);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        void flush();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const navigate = async (sec: Section) => {
    await flush();
    setSection(sec);
    setSelected(null);
    current.current = null;
    setQ("");
    setFilter("all");
    setChecked([]);
    setMessage("");
    if (sec === "media") {
      const all = await Promise.all(
        (["media", "pdfs"] as const).map(async (bucket) => {
          const { data, error } = await supabase.storage.from(bucket).list();
          if (error) throw error;
          return (data ?? []).filter((f) => f.id).map((f) => ({ name: f.name, bucket }));
        }),
      );
      setFiles(all.flat());
    }
  };
  const create = () => {
    const base = newRecord(
      section as ContentTable,
      locale,
      crypto.randomUUID(),
      crypto.randomUUID(),
    );
    current.current = base;
    setSelected(base);
    setStatus("");
  };
  const remove = async (ids: string[]) => {
    if (!confirm(locale === "ar" ? "حذف العناصر المحددة؟" : "Delete the selected items?")) return;
    if (timer.current) clearTimeout(timer.current);
    dirty.current = false;
    try {
      await deleteRecords(section as ContentTable, ids);
      setSelected(null);
      current.current = null;
      setChecked([]);
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t.error);
    }
  };
  const upload = async (file: File, bucket: "media" | "pdfs", field?: string) => {
    setBusy(true);
    setProgress(10);
    try {
      const result = await uploadFile(file, bucket);
      setProgress(100);
      if (field) {
        changeMany(
          field === "pdf_url"
            ? { pdf_url: result.url, pdf_path: result.path }
            : coverUpdate(result.path, result.url),
        );
        if (bucket === "pdfs") {
          const pdf = await import("pdfjs-dist");
          pdf.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url,
          ).href;
          const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
          const doc = await task.promise;
          change("pages", doc.numPages);
          change("file_size", file.size);
          await task.destroy();
        }
      } else await navigate("media");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  };
  const field = (key: string, label: string, type = "text") => (
    <div className="f" key={key}>
      <div className="admin-field-label">
        <label htmlFor={key}>{label}</label>
        <FieldHelp name={key} label={label} locale={locale} />
      </div>
      <input
        id={key}
        className="in"
        type={type}
        value={selected ? String(selected[key] ?? "") : ""}
        onChange={(e) => change(key, type === "number" ? Number(e.target.value) : e.target.value)}
      />
    </div>
  );
  const area = (key: string, label: string) => (
    <div className="f" key={key}>
      <div className="admin-field-label">
        <label htmlFor={key}>{label}</label>
        <FieldHelp name={key} label={label} locale={locale} />
      </div>
      <textarea
        id={key}
        className="in"
        value={selected ? String(selected[key] ?? "") : ""}
        onChange={(e) => change(key, e.target.value)}
      />
    </div>
  );
  const movePart = async (part: ContentRecord, direction: number) => {
    const parts = (rows.articles ?? [])
      .filter((a) => str(a, "series") === str(selected ?? part, "slug"))
      .sort((a, b) => Number(a["series_order"]) - Number(b["series_order"]));
    const idx = parts.findIndex((a) => a.id === part.id);
    const other = parts[idx + direction];
    if (!other) return;
    await Promise.all([
      saveRecord("articles", { ...part, series_order: other["series_order"] ?? 1 }),
      saveRecord("articles", { ...other, series_order: part["series_order"] ?? 1 }),
    ]);
    await load();
  };
  if (allowed === null)
    return (
      <div className="admin-scope login">
        <p>{locale === "ar" ? "جارٍ التحميل…" : "Loading…"}</p>
      </div>
    );
  if (!allowed)
    return (
      <div className="admin-scope">
        <div className="login">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setMessage("");
              const result = await supabase.auth.signInWithPassword({ email, password });
              if (result.error)
                setMessage(
                  result.error.status === 429
                    ? locale === "ar"
                      ? "انتظر قبل المحاولة مجددًا."
                      : "Please wait before trying again."
                    : result.error.message,
                );
              else {
                const ok = await adminAllowed();
                setAllowed(ok);
                if (!ok) setMessage(t.access);
              }
              setBusy(false);
            }}
          >
            <h1 lang="en">Aporia</h1>
            <p>
              {t.admin} · {t.signIn}
            </p>
            <input
              type="email"
              aria-label={t.email}
              placeholder={t.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              aria-label={t.password}
              placeholder={t.password}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button
              variant="editorial"
              size="editorial"
              className="btn pri"
              type="submit"
              disabled={busy}
            >
              {t.signIn}
            </Button>
            <p role="alert">{message}</p>
            <Button
              variant="editorial"
              size="editorial"
              className="btn ghost"
              onClick={() => setLocale(locale === "en" ? "ar" : "en")}
            >
              {locale === "en" ? "العربية" : "English"}
            </Button>
            <Link to="/$locale" params={{ locale }}>
              {t.view}
            </Link>
          </form>
        </div>
      </div>
    );
  const single = ["overview", "media", "settings"].includes(section);
  const list = rows[section as ContentTable] ?? [];
  const filtered = list.filter(
    (r) =>
      (filter === "all" || r["status"] === filter) &&
      titleOf(r, locale).toLowerCase().includes(q.toLowerCase()),
  );
  const doc = (selected?.["body_json"] ?? EMPTY_DOC) as unknown as RichDoc;
  const selectedRecord = selected ?? { id: "" };
  const articleLang: Locale = str(selectedRecord, "lang") === "ar" ? "ar" : "en";
  const categoryRecord = rows.categories?.find(
    (category) => str(category, "slug") === str(selectedRecord, "category"),
  );
  const seriesRecord = rows.series?.find(
    (series) => str(series, "slug") === str(selectedRecord, "series"),
  );
  const previewCategoryName = categoryRecord ? titleOf(categoryRecord, articleLang) : undefined;
  const previewSeriesName = seriesRecord ? titleOf(seriesRecord, articleLang) : undefined;
  const previewArticle: Article | undefined =
    selected && section === "articles"
      ? {
          id: selected.id,
          lang: articleLang,
          status: str(selected, "status") === "published" ? "published" : "draft",
          published_at: str(selected, "published_at") || null,
          created_at: str(selected, "created_at") || new Date().toISOString(),
          updated_at: str(selected, "updated_at") || new Date().toISOString(),
          is_placeholder: selected["is_placeholder"] === true,
          slug: str(selected, "slug"),
          title: str(selected, "title"),
          standfirst: str(selected, "standfirst"),
          category: str(selected, "category"),
          series: str(selected, "series") || null,
          series_order:
            typeof selected["series_order"] === "number" ? selected["series_order"] : null,
          cover_url: previewCoverUrl || str(selected, "cover_url") || null,
          cover_alt: str(selected, "cover_alt"),
          body_json: doc,
          featured: selected["featured"] === true,
          reading_minutes:
            typeof selected["reading_minutes"] === "number" ? selected["reading_minutes"] : 1,
        }
      : undefined;
  return (
    <div className="admin-scope" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div
        className={`app ${single ? "single" : ""}`}
        data-pane={selected || single ? "ed" : "list"}
      >
        <aside className="rail">
          <div className="brand" lang="en">
            Aporia
          </div>
          {(Object.keys(icons) as Section[]).map((sec) => {
            const Icon = icons[sec];
            return (
              <Button
                variant="editorial"
                size="editorial"
                key={sec}
                className="nv"
                aria-label={t[sec]}
                aria-current={section === sec}
                onClick={() => void navigate(sec)}
              >
                <Icon />
                <span>{t[sec]}</span>
                <span className="c">{rows[sec as ContentTable]?.length ?? ""}</span>
              </Button>
            );
          })}
          <span className="sp" />
          <div className="foot">
            <Link to="/$locale" params={{ locale }} target="_blank" rel="noopener noreferrer">
              {t.view}
            </Link>
            <Button
              variant="editorial"
              size="editorial"
              onClick={() => setLocale(locale === "en" ? "ar" : "en")}
            >
              {locale === "en" ? "العربية" : "English"}
            </Button>
            <Button
              variant="editorial"
              size="editorial"
              onClick={async () => {
                await flush();
                await queryClient.cancelQueries();
                queryClient.clear();
                await supabase.auth.signOut();
                setRows({});
                setSelected(null);
                setPassword("");
                setAllowed(false);
                await routeNavigate({ to: "/admin", replace: true });
              }}
            >
              <LogOut size={16} />
              {t.signOut}
            </Button>
          </div>
        </aside>
        <section className="list">
          <header className="lh">
            <h2>{t[section]}</h2>
            <Button variant="editorial" size="editorial" className="btn" onClick={create}>
              <Plus />
              {t.new}
            </Button>
          </header>
          <div className="lt">
            <div className="search">
              <input
                aria-label={t.search}
                placeholder={t.search}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="chips">
              {["all", "draft", "published"].map((s) => (
                <Button
                  key={s}
                  variant="editorial"
                  size="editorial"
                  className="chip"
                  aria-pressed={filter === s}
                  onClick={() => setFilter(s)}
                >
                  {t[s as "all" | "draft" | "published"]}
                </Button>
              ))}
              <select
                aria-label="Sort"
                onChange={(e) =>
                  setRows((r) => ({
                    ...r,
                    [section]: [...list].sort((a, b) =>
                      e.target.value === "title"
                        ? titleOf(a, locale).localeCompare(titleOf(b, locale))
                        : str(b, "updated_at").localeCompare(str(a, "updated_at")),
                    ),
                  }))
                }
              >
                <option value="date">{t.recent}</option>
                <option value="title">{t.title}</option>
              </select>
            </div>
            {checked.length > 0 && (
              <Button
                variant="editorial"
                size="editorial"
                className="btn danger"
                onClick={() => void remove(checked)}
              >
                <Trash2 />
                {t.delete} ({checked.length})
              </Button>
            )}
          </div>
          <div className="items">
            {filtered.map((r) => (
              <div className="list-record" key={r.id}>
                <input
                  type="checkbox"
                  aria-label={`${t.delete} ${titleOf(r, locale)}`}
                  checked={checked.includes(r.id)}
                  onChange={(e) =>
                    setChecked((ids) =>
                      e.target.checked ? [...ids, r.id] : ids.filter((id) => id !== r.id),
                    )
                  }
                />
                <Button
                  variant="editorial"
                  size="editorial"
                  className="it"
                  aria-current={selected?.id === r.id}
                  onClick={async () => {
                    await flush();
                    setSelected(r);
                    current.current = r;
                    setStatus("");
                  }}
                >
                  <b>{titleOf(r, locale) || t.new}</b>
                  <span className="m">
                    <span className={`pill ${r["status"] === "published" ? "pub" : "dr"}`}>
                      {r["status"] === "published" ? t.published : t.draft}
                    </span>
                    <span>{str(r, "lang").toUpperCase()}</span>
                    {r["is_placeholder"] && (
                      <span className="pill ph">
                        {locale === "ar" ? "محتوى تجريبي" : "Placeholder"}
                      </span>
                    )}
                  </span>
                </Button>
              </div>
            ))}
            {!filtered.length && <p className="empty">{t.empty}</p>}
          </div>
        </section>
        <main className="ed">
          {message && (
            <p className="admin-alert" role="alert">
              {message}
            </p>
          )}
          {section === "overview" && (
            <div className="eb">
              <div className="ei wide">
                <h1 className="pg">{t.overview}</h1>
                <div className="cards">
                  {contentTables.map((table) => (
                    <Button
                      key={table}
                      variant="editorial"
                      size="editorial"
                      className="card"
                      onClick={() => void navigate(table)}
                    >
                      <span className="num">{rows[table]?.length ?? 0}</span>
                      <span className="lb">
                        {t[table]} ·{" "}
                        {rows[table]?.filter((r) => r["status"] === "published").length ?? 0}{" "}
                        {t.published}
                      </span>
                    </Button>
                  ))}
                </div>
                <h2 className="sec-t">{t.recent}</h2>
                {Object.values(rows)
                  .flat()
                  .filter((r): r is ContentRecord => !!r)
                  .sort((a, b) => str(b, "updated_at").localeCompare(str(a, "updated_at")))
                  .slice(0, 8)
                  .map((r) => (
                    <div key={r.id} className="admin-recent">
                      {titleOf(r, locale)}
                      <span>{str(r, "updated_at").slice(0, 10)}</span>
                    </div>
                  ))}
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn danger"
                  onClick={async () => {
                    if (!confirm(t.purge + "?")) return;
                    for (const table of contentTables) {
                      const ids = (rows[table] ?? [])
                        .filter((r) => r["is_placeholder"])
                        .map((r) => r.id);
                      if (ids.length) await deleteRecords(table, ids);
                    }
                    await load();
                  }}
                >
                  <Trash2 />
                  {t.purge}
                </Button>
              </div>
            </div>
          )}
          {section === "settings" && (
            <SiteSettings
              locale={locale}
              settings={settings}
              onChange={(key, value) => setSettings((s) => ({ ...s, [key]: value }))}
              onSave={async () => {
                const { error } = await supabase.from("site_settings").upsert({ id: 1, settings });
                setMessage(error?.message ?? t.saved);
              }}
            />
          )}
          {section === "media" && (
            <div className="eb">
              <div className="ei wide">
                <h1 className="pg">{t.media}</h1>
                <label className="btn">
                  {t.upload}
                  <input
                    type="file"
                    accept="image/*,video/*,audio/*,application/pdf"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void upload(f, f.type === "application/pdf" ? "pdfs" : "media");
                    }}
                  />
                </label>
                {busy && <progress max={100} value={progress} />}
                <div className="media-list">
                  {files.map((f) => (
                    <div className="admin-recent" key={f.name}>
                      <span>{f.name}</span>
                      <Button
                        variant="editorial"
                        size="editorial"
                        aria-label="Copy URL"
                        title="Copy URL"
                        onClick={async () => {
                          const { data, error } = await supabase.storage
                            .from(f.bucket)
                            .createSignedUrl(f.name, 3600);
                          if (error) setMessage(error.message);
                          else await navigator.clipboard.writeText(data.signedUrl);
                        }}
                      >
                        <Copy size={16} />
                      </Button>
                      <Button
                        variant="editorial"
                        size="editorial"
                        aria-label={t.delete}
                        title={t.delete}
                        onClick={async () => {
                          if (!confirm(t.delete + "?")) return;
                          const { error } = await supabase.storage.from(f.bucket).remove([f.name]);
                          if (error) setMessage(error.message);
                          else await navigate("media");
                        }}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {!single && selected && (
            <>
              <header className="eh">
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn back"
                  aria-label={t.back}
                  onClick={async () => {
                    await flush();
                    setSelected(null);
                    current.current = null;
                  }}
                >
                  <ArrowLeft />
                </Button>
                <span className="st" role="status">
                  {status}
                </span>
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn ghost"
                  onClick={() => setPreview(!preview)}
                >
                  <Eye />
                  {t.preview}
                </Button>
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn"
                  title={t.duplicate}
                  aria-label={t.duplicate}
                  onClick={async () => {
                    await flush();
                    const copy = {
                      ...selected,
                      id: crypto.randomUUID(),
                      slug: str(selected, "slug") + "-" + crypto.randomUUID().slice(0, 6),
                      status: "draft",
                      is_placeholder: false,
                    };
                    await saveRecord(section as ContentTable, copy);
                    await load();
                    setSelected(copy);
                    current.current = copy;
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn danger"
                  aria-label={t.delete}
                  onClick={() => void remove([selected.id])}
                >
                  <Trash2 />
                </Button>
                <Button
                  variant="editorial"
                  size="editorial"
                  className="btn pri"
                  onClick={() => void persist(current.current ?? selected, section as ContentTable)}
                >
                  <Save />
                  {t.save}
                </Button>
              </header>
              <div className="eb">
                <div className="ei wide">
                  {section === "categories" || section === "series" ? (
                    <>
                      {field(
                        section === "categories" ? "name_en" : "title_en",
                        section === "categories" ? t.nameEn : t.titleEn,
                      )}
                      {field(
                        section === "categories" ? "name_ar" : "title_ar",
                        section === "categories" ? t.nameAr : t.titleAr,
                      )}
                      {area("description_en", t.descriptionEn)}
                      {area("description_ar", t.descriptionAr)}
                      {field("slug", t.slug)}
                      {field("sort_order", t.order, "number")}
                    </>
                  ) : (
                    <>
                      {field("title", t.title)}
                      <div className="grid2">
                        {field("slug", t.slug)}
                        <div className="f">
                          <label>{t.language}</label>
                          <select
                            className="in"
                            value={str(selected, "lang")}
                            onChange={(e) => change("lang", e.target.value)}
                          >
                            <option value="en">English</option>
                            <option value="ar">العربية</option>
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                  {section !== "categories" && (
                    <div className="grid2">
                      <div className="f">
                        <div className="admin-field-label">
                          <label>{t.status}</label>
                          <FieldHelp name="status" label={t.status} locale={locale} />
                        </div>
                        <select
                          className="in"
                          value={str(selected, "status")}
                          onChange={(e) => change("status", e.target.value)}
                        >
                          <option value="draft">{t.draft}</option>
                          <option value="published">{t.published}</option>
                        </select>
                      </div>
                      {section !== "series" && (
                        <div className="f">
                          <div className="admin-field-label">
                            <label>{t.date}</label>
                            <FieldHelp name="published_at" label={t.date} locale={locale} />
                          </div>
                          <input
                            className="in"
                            type="datetime-local"
                            value={str(selected, "published_at").slice(0, 16)}
                            onChange={(e) =>
                              change(
                                "published_at",
                                e.target.value ? new Date(e.target.value).toISOString() : null,
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                  {(section === "articles" || section === "thoughts") && (
                    <div className="grid2">
                      <div className="f">
                        <div className="admin-field-label">
                          <label>{t.category}</label>
                          <FieldHelp name="category" label={t.category} locale={locale} />
                        </div>
                        <select
                          className="in"
                          value={str(selected, "category")}
                          onChange={(e) => change("category", e.target.value || null)}
                        >
                          <option value="">{t.noCategory}</option>
                          {rows.categories?.map((c) => (
                            <option key={c.id} value={str(c, "slug")}>
                              {titleOf(c, locale)}
                            </option>
                          ))}
                        </select>
                      </div>
                      {section === "articles" && (
                        <>
                          <div className="f">
                            <div className="admin-field-label">
                              <label>{t.seriesLabel}</label>
                              <FieldHelp name="series" label={t.seriesLabel} locale={locale} />
                            </div>
                            <select
                              className="in"
                              value={str(selected, "series")}
                              onChange={(e) => {
                                change("series", e.target.value || null);
                                change(
                                  "series_order",
                                  e.target.value
                                    ? (rows.articles ?? []).filter(
                                        (a) => str(a, "series") === e.target.value,
                                      ).length + 1
                                    : null,
                                );
                              }}
                            >
                              <option value="">{t.noSeries}</option>
                              {rows.series?.map((s) => (
                                <option key={s.id} value={str(s, "slug")}>
                                  {titleOf(s, locale)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="f">
                            <label>{t.part}</label>
                            <input
                              className="in"
                              type="number"
                              min={1}
                              disabled={!str(selected, "series")}
                              value={String(selected["series_order"] ?? "")}
                              onChange={(e) =>
                                change("series_order", Math.max(1, Number(e.target.value)))
                              }
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {section === "articles" && (
                    <>
                      {area("standfirst", t.excerpt)}
                      <label className="tog">
                        <input
                          type="checkbox"
                          checked={selected["featured"] === true}
                          onChange={(e) => change("featured", e.target.checked)}
                        />
                        {locale === "ar" ? "مميز في الصفحة الرئيسية" : "Featured on home page"}
                      </label>
                      <FieldHelp
                        name="featured"
                        label={
                          locale === "ar" ? "مميز في الصفحة الرئيسية" : "Featured on home page"
                        }
                        locale={locale}
                      />
                    </>
                  )}
                  {(section === "articles" || section === "books") && (
                    <CoverUpload
                      locale={locale}
                      url={previewCoverUrl || str(selected, "cover_url")}
                      busy={busy}
                      onUpload={(file) => upload(file, "media", "cover_url")}
                      onUrlChange={(url) => changeMany({ cover_url: url, cover_path: null })}
                    />
                  )}
                  {section === "articles" &&
                    field("cover_alt", locale === "ar" ? "وصف صورة الغلاف" : "Cover description")}
                  {section === "articles" && previewArticle && (
                    <ArticleLayoutEditor
                      article={previewArticle}
                      doc={doc}
                      locale={locale}
                      categoryName={previewCategoryName}
                      seriesName={previewSeriesName}
                      onChange={(nextDoc) =>
                        changeMany({
                          body_json: nextDoc as unknown as Json,
                          body_html: "",
                          reading_minutes: readingMinutes(nextDoc, articleLang),
                        })
                      }
                    />
                  )}
                  {(section === "articles" ||
                    section === "thoughts" ||
                    section === "practices") && (
                    <>
                      <h2 className="sec-t">{t.body}</h2>
                      <Suspense
                        fallback={
                          <p>{locale === "ar" ? "جارٍ تحميل المحرر…" : "Loading editor…"}</p>
                        }
                      >
                        <RichEditor
                          key={selected.id}
                          doc={doc}
                          locale={articleLang}
                          preview={preview}
                          articleTemplate={section === "articles"}
                          previewNode={
                            previewArticle && typeof document !== "undefined" ? (
                              createPortal(
                                <div className="editor-preview article-preview">
                                <button
                                  type="button"
                                  className="article-preview-close"
                                  onClick={() => setPreview(false)}
                                >
                                  {locale === "ar" ? "إغلاق المعاينة" : "Close preview"}
                                </button>
                                <ArticleTemplate
                                  article={previewArticle}
                                  locale={articleLang}
                                  categoryName={previewCategoryName}
                                  seriesName={previewSeriesName}
                                  preview
                                />
                                </div>,
                                document.body,
                              )
                            ) : undefined
                          }
                          onChange={(d, html) => {
                            const values: Record<string, Json> = {
                              body_json: d as unknown as Json,
                              body_html: html,
                            };
                            if (section === "practices")
                              values["description_json"] = d as unknown as Json;
                            if (section === "articles")
                              values["reading_minutes"] = readingMinutes(d, articleLang);
                            changeMany(values);
                          }}
                        />
                      </Suspense>
                    </>
                  )}
                  {section === "practices" && (
                    <>
                      {area("summary", t.excerpt)}
                      {field("duration_minutes", t.duration, "number")}
                      <h2 className="sec-t">{t.steps}</h2>
                      {(Array.isArray(selected["steps"]) ? selected["steps"] : []).map(
                        (step, i) => (
                          <div className="step" key={i}>
                            <span>{i + 1}</span>
                            <input
                              className="in"
                              value={String(step)}
                              onChange={(e) => {
                                const steps = [...(selected["steps"] as Json[])];
                                steps[i] = e.target.value;
                                change("steps", steps);
                              }}
                            />
                            <div className="ctl">
                              <Button
                                variant="editorial"
                                size="editorial"
                                aria-label="Move up"
                                onClick={() => {
                                  const steps = [...(selected["steps"] as Json[])];
                                  if (i > 0) {
                                    const prev = steps[i - 1] ?? "";
                                    steps[i - 1] = steps[i] ?? "";
                                    steps[i] = prev;
                                    change("steps", steps);
                                  }
                                }}
                              >
                                <ArrowUp size={16} />
                              </Button>
                              <Button
                                variant="editorial"
                                size="editorial"
                                aria-label={t.remove}
                                onClick={() =>
                                  change(
                                    "steps",
                                    (selected["steps"] as Json[]).filter((_, j) => j !== i),
                                  )
                                }
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          </div>
                        ),
                      )}
                      <Button
                        variant="editorial"
                        size="editorial"
                        className="btn"
                        onClick={() =>
                          change("steps", [...((selected["steps"] as Json[]) ?? []), ""])
                        }
                      >
                        <Plus />
                        {t.addStep}
                      </Button>
                    </>
                  )}
                  {section === "books" && (
                    <>
                      {field("author", t.author)}
                      <div className="f">
                        <label>{t.pdf}</label>
                        <input
                          type="file"
                          accept="application/pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void upload(f, "pdfs", "pdf_url");
                          }}
                        />
                      </div>
                      {field("pdf_url", t.pdf)}
                      {field("pages", t.pages, "number")}
                    </>
                  )}
                  {section === "series" && (
                    <>
                      <h2 className="sec-t">{t.parts}</h2>
                      {(rows.articles ?? [])
                        .filter((a) => str(a, "series") === str(selected, "slug"))
                        .sort((a, b) => Number(a["series_order"]) - Number(b["series_order"]))
                        .map((a) => (
                          <div className="step" key={a.id}>
                            <span>{String(a["series_order"])}</span>
                            <span className="pt">{titleOf(a, locale)}</span>
                            <div className="ctl">
                              <Button
                                variant="editorial"
                                size="editorial"
                                aria-label="Move up"
                                onClick={() => void movePart(a, -1)}
                              >
                                <ArrowUp />
                              </Button>
                              <Button
                                variant="editorial"
                                size="editorial"
                                aria-label="Move down"
                                onClick={() => void movePart(a, 1)}
                              >
                                <ArrowDown />
                              </Button>
                              <Button
                                variant="editorial"
                                size="editorial"
                                aria-label={t.remove}
                                onClick={async () => {
                                  await saveRecord("articles", {
                                    ...a,
                                    series: null,
                                    series_order: null,
                                  });
                                  await load();
                                }}
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          </div>
                        ))}
                      <select
                        className="in"
                        aria-label={t.addPart}
                        value=""
                        onChange={async (e) => {
                          const a = rows.articles?.find((a) => a.id === e.target.value);
                          if (a) {
                            await flush();
                            await saveRecord("articles", {
                              ...a,
                              series: str(selected, "slug"),
                              series_order:
                                (rows.articles ?? []).filter(
                                  (a) => str(a, "series") === str(selected, "slug"),
                                ).length + 1,
                            });
                            await load();
                          }
                        }}
                      >
                        <option value="">{t.addPart}</option>
                        {rows.articles
                          ?.filter((a) => !a["series"])
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {titleOf(a, locale)}
                            </option>
                          ))}
                      </select>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
          {!single && !selected && <div className="empty">{t.empty}</div>}
        </main>
      </div>
    </div>
  );
}
