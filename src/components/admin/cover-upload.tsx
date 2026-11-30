import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/domain/types";
import { adminText } from "@/lib/i18n/admin";
import { FieldHelp } from "./field-help";

export function CoverUpload({
  locale,
  url,
  busy,
  onUpload,
  onUrlChange,
}: {
  locale: Locale;
  url: string;
  busy: boolean;
  onUpload: (file: File) => Promise<void>;
  onUrlChange: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const t = adminText[locale];
  return (
    <div className="f">
      <div className="admin-field-label">
        <label htmlFor="cover-url">{t.cover}</label>
        <FieldHelp name="cover" label={t.cover} locale={locale} />
      </div>
      {url && <img className="admin-cover" src={url} alt={t.cover} />}
      <input
        ref={input}
        className="admin-file-input"
        type="file"
        accept="image/*"
        aria-label={t.cover}
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onUpload(file);
          event.target.value = "";
        }}
      />
      <Button
        variant="editorial"
        size="editorial"
        className="btn"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <ImagePlus />
        {busy
          ? locale === "ar"
            ? "جارٍ الرفع…"
            : "Uploading…"
          : locale === "ar"
            ? "إرفاق صورة من الجهاز"
            : "Attach image from device"}
      </Button>
      <input
        id="cover-url"
        type="url"
        className="in"
        dir="ltr"
        aria-label={locale === "ar" ? "رابط الغلاف" : "Cover URL"}
        value={url}
        onChange={(event) => onUrlChange(event.target.value)}
      />
    </div>
  );
}
