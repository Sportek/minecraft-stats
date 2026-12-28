"use client";

import { CreatorCard } from "@/components/creators/creator-card";
import type { Creator } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card hover:border-accent"
  }`;

export function CreatorsDirectory({ creators }: Readonly<{ creators: Creator[] }>) {
  const t = useTranslations("Creators.directory");
  const locale = useLocale();
  const [platform, setPlatform] = useState<number | null>(null);
  const [language, setLanguage] = useState<string | null>(null);

  const platforms = new Map(creators.flatMap((creator) => creator.platforms).map((entry) => [entry.id, entry.name]));
  const languages = [...new Set(creators.map((creator) => creator.locale))];
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const shown = creators.filter(
    (creator) =>
      (platform === null || creator.platforms.some((entry) => entry.id === platform)) &&
      (language === null || creator.locale === language),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={chipClass(platform === null)} onClick={() => setPlatform(null)}>
          {t("allPlatforms")}
        </button>
        {[...platforms].map(([id, name]) => (
          <button type="button" key={id} className={chipClass(platform === id)} onClick={() => setPlatform(id)}>
            {name}
          </button>
        ))}
      </div>
      {languages.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chipClass(language === null)} onClick={() => setLanguage(null)}>
            {t("allLanguages")}
          </button>
          {languages.map((code) => (
            <button type="button" key={code} className={chipClass(language === code)} onClick={() => setLanguage(code)}>
              {languageNames.of(code)}
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {shown.map((creator) => (
            <li key={creator.handle}>
              <CreatorCard creator={creator} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
