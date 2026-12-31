"use client";

import { inputClass } from "@/lib/form-classes";
import { ImageField } from "@/components/link-editor/image-field";
import type { Appearance } from "@/components/link-editor/preview";
import { BlockButton } from "@/components/ui/block-button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";

const THEMES = ["auto", "light", "dark"] as const;
const LANGUAGES = { fr: "Français", en: "English", es: "Español" };

export function AppearanceTab({
  value,
  onChange,
}: Readonly<{ value: Appearance; onChange: (value: Appearance) => void }>) {
  const t = useTranslations("LinkEditor.appearance");
  const set = (fields: Partial<Appearance>) => onChange({ ...value, ...fields });
  // Read from the theme, whose colour differs between environments. Safe: this tab only renders in the browser.
  const [defaultAccent] = useState(() => getComputedStyle(document.documentElement).getPropertyValue("--block-blue").trim());

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-tile p-4">
      <ImageField label={t("avatar")} value={value.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} />
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold" htmlFor="page-name">{t("displayName")}</label>
        <input
          className={inputClass}
          id="page-name"
          value={value.displayName}
          maxLength={60}
          onChange={(event) => set({ displayName: event.target.value })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold" htmlFor="page-bio">{t("bio")}</label>
        <textarea
          id="page-bio"
          value={value.bio ?? ""}
          maxLength={300}
          rows={3}
          onChange={(event) => set({ bio: event.target.value || null })}
          className={cn(inputClass, "h-auto py-2")}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-bold" htmlFor="page-theme">{t("theme")}</label>
          <select
            id="page-theme"
            value={value.theme}
            onChange={(event) => set({ theme: event.target.value as Appearance["theme"] })}
            className={inputClass}
          >
            {THEMES.map((theme) => (
              <option key={theme} value={theme}>
                {t(`themes.${theme}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-bold" htmlFor="page-locale">{t("language")}</label>
          <select
            id="page-locale"
            value={value.locale}
            onChange={(event) => set({ locale: event.target.value })}
            className={inputClass}
          >
            {Object.entries(LANGUAGES).map(([locale, name]) => (
              <option key={locale} value={locale}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <label className="text-sm font-bold" htmlFor="page-accent">{t("accent")}</label>
        <input
          id="page-accent"
          type="color"
          value={value.accentColor ?? defaultAccent}
          onChange={(event) => set({ accentColor: event.target.value })}
          className="h-9 w-14 cursor-pointer rounded-md border border-line bg-tile"
        />
        {value.accentColor && (
          <BlockButton variant="stone" size="sm" onClick={() => set({ accentColor: null })}>
            {t("resetAccent")}
          </BlockButton>
        )}
      </div>
    </div>
  );
}
