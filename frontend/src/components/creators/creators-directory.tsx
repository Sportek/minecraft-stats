"use client";

import { CreatorCard } from "@/components/creators/creator-card";
import { PlatformGlyph } from "@/components/link-page/platform-icon";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { LanguageFlag } from "@/components/ui/language-flag";
import { cn } from "@/lib/utils";
import type { Creator } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

// Stores and code hosting are not channels: they stay on the cards only.
const NOT_FILTERS = new Set(["Shop", "GitHub"]);

export function CreatorsDirectory({ creators }: Readonly<{ creators: Creator[] }>) {
  const t = useTranslations("Creators.directory");
  const locale = useLocale();
  const [platform, setPlatform] = useState<number | null>(null);
  const [language, setLanguage] = useState<string | null>(null);

  const channels = creators.flatMap((creator) => creator.platforms).filter((entry) => !NOT_FILTERS.has(entry.name));
  const platforms = new Map(channels.map((entry) => [entry.id, entry]));
  const languages = [...new Set(creators.map((creator) => creator.locale))];
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const shown = creators.filter(
    (creator) =>
      (platform === null || creator.platforms.some((entry) => entry.id === platform)) &&
      (language === null || creator.locale === language)
  );

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <BlockButtonGroup className="max-sm:-mx-5 max-sm:max-w-[calc(100%+2.5rem)] max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-5 max-sm:py-2 [&>*]:shrink-0">
          <BlockButton size="sm" variant="stone" aria-pressed={platform === null} onClick={() => setPlatform(null)}>
            {t("allPlatforms")}
          </BlockButton>
          {[...platforms.values()].map((entry) => (
            <BlockButton
              key={entry.id}
              size="sm"
              variant="stone"
              aria-pressed={platform === entry.id}
              onClick={() => setPlatform(entry.id)}
            >
              <PlatformGlyph item={{ url: "", platform: entry }} className="size-4" />
              {entry.name}
            </BlockButton>
          ))}
        </BlockButtonGroup>
        {languages.length > 1 && (
          <div className="flex rounded-md border border-line bg-tile">
            {languages.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={language === code}
                aria-label={languageNames.of(code)}
                title={languageNames.of(code)}
                onClick={() => setLanguage(language === code ? null : code)}
                className={cn(
                  "flex size-11 cursor-pointer items-center justify-center first:rounded-l-md last:rounded-r-md hover:bg-panel",
                  language === code && "bg-sky hover:bg-sky"
                )}
              >
                <LanguageFlag code={code} />
              </button>
            ))}
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {t("count", { count: shown.length })}
      </p>
      {shown.length === 0 ? (
        <p className="rounded-lg border border-line bg-tile px-6 py-10 text-center text-sm text-ink-muted">{t("noMatch")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((creator) => (
            <li key={creator.handle} className="min-w-0">
              <CreatorCard creator={creator} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
