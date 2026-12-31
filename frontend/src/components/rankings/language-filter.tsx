import { useLocale, useTranslations } from "next-intl";
import { BlockButton } from "@/components/ui/block-button";
import { focusClass } from "@/components/header/menu";
import { LanguageFlag } from "@/components/ui/language-flag";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Language } from "@/types/server";

/** Each language under its own name, except the catch-all one, which is translated. */
export function useNativeLanguageName() {
  const t = useTranslations("Rankings.filters");

  return (language: Language) => (language.code === "other" ? t("otherLanguage") : language.name);
}

export function useLanguageName() {
  const locale = useLocale();
  const t = useTranslations("Rankings.filters");
  const names = new Intl.DisplayNames(locale, { type: "language", fallback: "none" });

  return (language: Language) => {
    if (language.code === "other") return t("otherLanguage");
    const name = names.of(language.code) ?? language.name;
    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  };
}

interface LanguageFilterProps {
  languages: Language[];
  selectedIds: number[];
  onToggle: (id: number) => void;
}

export function LanguageFilter({ languages, selectedIds, onToggle }: Readonly<LanguageFilterProps>) {
  const t = useTranslations("Rankings.filters");
  const languageName = useLanguageName();
  const selected = languages.filter((language) => selectedIds.includes(language.id));

  let label = <>{t("language")}</>;
  if (selected.length === 1) {
    label = (
      <>
        <LanguageFlag code={selected[0].code} />
        {languageName(selected[0])}
      </>
    );
  } else if (selected.length > 1) {
    label = <>{t("languageCount", { count: selected.length })}</>;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <BlockButton size="sm" variant={selected.length > 0 ? "blue" : "stone"}>
          {label}
        </BlockButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-80 w-64 overflow-y-auto border-line bg-page p-2">
        {languages.map((language) => {
          const isSelected = selectedIds.includes(language.id);

          return (
            <button
              key={language.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(language.id)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 rounded p-2.5 text-left text-[15px] font-semibold text-ink hover:bg-panel",
                isSelected && "bg-panel",
                focusClass
              )}
            >
              <LanguageFlag code={language.code} />
              {languageName(language)}
              {isSelected && <span aria-hidden="true" className="ml-auto text-data">✓</span>}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
