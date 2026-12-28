"use client";

import { ImageField } from "@/components/link-editor/image-field";
import type { Appearance } from "@/components/link-editor/preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IS_STAGING } from "@/lib/brand";
import { useTranslations } from "next-intl";

const DEFAULT_ACCENT = IS_STAGING ? "#ffa31a" : "#1aa3ff";
const THEMES = ["auto", "light", "dark"] as const;
const LANGUAGES = { fr: "Français", en: "English", es: "Español" };
const SELECT = "h-10 rounded-md border border-input bg-background px-3 text-sm";

export function AppearanceTab({
  value,
  onChange,
}: Readonly<{ value: Appearance; onChange: (value: Appearance) => void }>) {
  const t = useTranslations("LinkEditor.appearance");
  const set = (fields: Partial<Appearance>) => onChange({ ...value, ...fields });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <ImageField label={t("avatar")} value={value.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="page-name">{t("displayName")}</Label>
        <Input
          id="page-name"
          value={value.displayName}
          maxLength={60}
          onChange={(event) => set({ displayName: event.target.value })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="page-bio">{t("bio")}</Label>
        <textarea
          id="page-bio"
          value={value.bio ?? ""}
          maxLength={300}
          rows={3}
          onChange={(event) => set({ bio: event.target.value })}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="page-theme">{t("theme")}</Label>
          <select
            id="page-theme"
            value={value.theme}
            onChange={(event) => set({ theme: event.target.value as Appearance["theme"] })}
            className={SELECT}
          >
            {THEMES.map((theme) => (
              <option key={theme} value={theme}>
                {t(`themes.${theme}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="page-locale">{t("language")}</Label>
          <select
            id="page-locale"
            value={value.locale}
            onChange={(event) => set({ locale: event.target.value })}
            className={SELECT}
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
        <Label htmlFor="page-accent">{t("accent")}</Label>
        <input
          id="page-accent"
          type="color"
          value={value.accentColor ?? DEFAULT_ACCENT}
          onChange={(event) => set({ accentColor: event.target.value })}
          className="h-9 w-14 cursor-pointer rounded-md border border-input bg-background"
        />
        {value.accentColor && (
          <Button type="button" variant="ghost" size="sm" onClick={() => set({ accentColor: null })}>
            {t("resetAccent")}
          </Button>
        )}
      </div>
    </div>
  );
}
