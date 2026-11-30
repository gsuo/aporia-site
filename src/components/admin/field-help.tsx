import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fieldHelp } from "@/lib/i18n/admin-help";
import type { Locale } from "@/lib/domain/types";

export function FieldHelp({
  name,
  label,
  locale,
}: {
  name: string;
  label: string;
  locale: Locale;
}) {
  const text = fieldHelp(name, locale);
  if (!text) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="editorial"
          size="editorial"
          className="admin-help"
          aria-label={`${locale === "ar" ? "شرح" : "Explain"}: ${label}`}
        >
          !
        </Button>
      </PopoverTrigger>
      <PopoverContent
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale}
        className="admin-help-content"
      >
        <p>{text}</p>
      </PopoverContent>
    </Popover>
  );
}
