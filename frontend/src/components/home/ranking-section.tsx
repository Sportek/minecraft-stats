"use client";

import { Podium } from "@/components/rankings/podium";
import { RankRow } from "@/components/rankings/rank-row";
import { NO_FILTERS } from "@/components/rankings/filters";
import type { RankingPage } from "@/components/rankings/server-row";
import { useRanking } from "@/components/rankings/use-ranking";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { PODIUM_SIZE, RANKING_SORTS, type RankingSort } from "@/http/rankings";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { HomeSection } from "./section";

const HOME_RANKING_SIZE = 6;

export function RankingSection({ initial }: Readonly<{ initial: RankingPage | null }>) {
  const t = useTranslations("Home.ranking");
  const tRankings = useTranslations("Rankings");
  const [sort, setSort] = useState<RankingSort>("players");
  const { result, hasFailed, isLoading, retry } = useRanking(
    sort,
    NO_FILTERS,
    sort === "players" ? initial : null,
    HOME_RANKING_SIZE
  );
  // The server rendered page holds more servers than the list shows.
  const rows = result?.rows.slice(0, HOME_RANKING_SIZE) ?? [];

  return (
    <HomeSection title={t("title")} link={{ href: `/rankings/${sort}`, label: t("all") }}>
      <div className="overflow-x-auto [scrollbar-width:none] max-sm:-mx-4 max-sm:px-4">
        <BlockButtonGroup className="w-max min-w-full flex-nowrap py-1.5">
          {RANKING_SORTS.map((item) => (
            <BlockButton key={item} size="sm" variant="stone" aria-pressed={item === sort} onClick={() => setSort(item)}>
              {tRankings(`sections.${item}.nav`)}
            </BlockButton>
          ))}
        </BlockButtonGroup>
      </div>
      {hasFailed && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p className="text-ink-muted">{t("error")}</p>
          <BlockButton size="sm" variant="stone" onClick={retry}>
            {t("retry")}
          </BlockButton>
        </div>
      )}
      <div className={cn("@container", isLoading && "opacity-60")}>
        <Podium rows={rows.slice(0, PODIUM_SIZE)} sort={sort} className="mb-3 @min-[761px]:hidden" />
        <ol className="overflow-hidden rounded-lg border border-line empty:hidden">
          {rows.map((row, index) => (
            <RankRow key={row.id} rank={index + 1} row={row} sort={sort} className={index < PODIUM_SIZE ? "@max-[760px]:hidden" : undefined} />
          ))}
        </ol>
      </div>
    </HomeSection>
  );
}
