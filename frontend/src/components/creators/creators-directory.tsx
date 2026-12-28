"use client";

import { CreatorCard } from "@/components/creators/creator-card";
import { cn } from "@/lib/utils";
import type { Creator } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

function Chip({ active, color, label, onClick }: Readonly<{ active: boolean; color?: string; label: string; onClick: () => void }>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
        active ? "border-accent bg-accent/10 text-accent" : "border-border bg-card hover:border-accent",
      )}
    >
      {color && <span className="size-2 rounded-full ring-1 ring-border" style={{ backgroundColor: color }} />}
      {label}
    </button>
  );
}

export function CreatorsDirectory({ creators }: Readonly<{ creators: Creator[] }>) {
  const t = useTranslations("Creators.directory");
  const locale = useLocale();
  const [platform, setPlatform] = useState<number | null>(null);
  const [language, setLanguage] = useState<string | null>(null);

  const platforms = new Map(creators.flatMap((creator) => creator.platforms).map((entry) => [entry.id, entry]));
  const languages = [...new Set(creators.map((creator) => creator.locale))];
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const shown = creators.filter(
    (creator) =>
      (platform === null || creator.platforms.some((entry) => entry.id === platform)) &&
      (language === null || creator.locale === language),
  );

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Chip active={platform === null} label={t("allPlatforms")} onClick={() => setPlatform(null)} />
        {[...platforms.values()].map(({ id, name, color }) => (
          <Chip key={id} active={platform === id} color={color} label={name} onClick={() => setPlatform(id)} />
        ))}
        {languages.length > 1 && (
          <>
            <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
            <Chip active={language === null} label={t("allLanguages")} onClick={() => setLanguage(null)} />
            {languages.map((code) => (
              <Chip
                key={code}
                active={language === code}
                label={languageNames.of(code) ?? code}
                onClick={() => setLanguage(code)}
              />
            ))}
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("count", { count: shown.length })}</p>
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          {t("noMatch")}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((creator) => (
            <li key={creator.handle}>
              <CreatorCard creator={creator} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
