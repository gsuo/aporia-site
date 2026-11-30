import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Json } from "@/integrations/supabase/types";
import type { Locale } from "@/lib/domain/types";
import { adminText } from "@/lib/i18n/admin";
import { settingFields, settingLabel } from "@/lib/i18n/admin-help";
import { FieldHelp } from "./field-help";

export function SiteSettings({
  locale,
  settings,
  onChange,
  onSave,
}: {
  locale: Locale;
  settings: Record<string, Json | undefined>;
  onChange: (key: string, value: Json) => void;
  onSave: () => Promise<void>;
}) {
  const t = adminText[locale];
  return (
    <div className="eb">
      <div className="ei">
        <h1 className="pg">{t.settings}</h1>
        {settingFields.map((key) => (
          <div className="f" key={key}>
            <div className="admin-field-label">
              <label htmlFor={`setting-${key}`}>{settingLabel(key, locale)}</label>
              <FieldHelp name={key} label={settingLabel(key, locale)} locale={locale} />
            </div>
            <input
              id={`setting-${key}`}
              className="in"
              type={key.endsWith("_url") ? "url" : "text"}
              dir={key.endsWith("_ar") ? "rtl" : "ltr"}
              value={String(settings[key] ?? "")}
              onChange={(event) => onChange(key, event.target.value)}
            />
          </div>
        ))}
        <div className="f">
          <div className="admin-field-label">
            <label htmlFor="setting-default-language">{t.language}</label>
            <FieldHelp name="default_language" label={t.language} locale={locale} />
          </div>
          <select
            id="setting-default-language"
            className="in"
            value={String(settings["default_language"] ?? "en")}
            onChange={(event) => onChange("default_language", event.target.value)}
          >
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </div>
        <Button
          variant="editorial"
          size="editorial"
          className="btn pri"
          onClick={() => void onSave()}
        >
          <Save />
          {t.save}
        </Button>
      </div>
    </div>
  );
}
