"use client";

import { Podium } from "@/components/rankings/podium";
import { RankRow } from "@/components/rankings/rank-row";
import { type RankingPage, toRankingPage } from "@/components/rankings/server-row";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { fetcher } from "@/app/_cheatcode";
import { PODIUM_SIZE, RANKING_SORTS, type RankingSort } from "@/http/rankings";
import { getClientApiUrl } from "@/lib/domain";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";
import { HomeSection } from "./section";

const HOME_RANKING_SIZE = 6;

export function RankingSection({ initial }: Readonly<{ initial: RankingPage | null }>) {
  const t = useTranslations("Home.ranking");
  const tRankings = useTranslations("Rankings");
  const [sort, setSort] = useState<RankingSort>("players");
  const isInitial = sort === "players" && initial !== null;
  const { data } = useSWR(
    isInitial ? null : `${getClientApiUrl()}/servers/paginate?sort=${sort}&limit=${HOME_RANKING_SIZE}`,
    async (url: string) => toRankingPage(await fetcher(url)),
    { keepPreviousData: true }
  );
  const rows = (isInitial ? initial.rows : (data?.rows ?? initial?.rows ?? [])).slice(0, HOME_RANKING_SIZE);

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
      <div className="@container">
        <Podium rows={rows.slice(0, PODIUM_SIZE)} sort={sort} className="mb-3 @min-[761px]:hidden" />
        <ol className="overflow-hidden rounded-lg border border-line">
          {rows.map((row, index) => (
            <RankRow key={row.id} rank={index + 1} row={row} sort={sort} className={index < PODIUM_SIZE ? "@max-[760px]:hidden" : undefined} />
          ))}
        </ol>
      </div>
    </HomeSection>
  );
}
