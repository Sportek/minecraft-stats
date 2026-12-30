"use client";

import { fetcher } from "@/app/_cheatcode";
import { toRankingPage } from "@/components/rankings/server-row";
import { BlockButton } from "@/components/ui/block-button";
import { Skeleton } from "@/components/ui/skeleton";
import { MAX_FAVORITES, useFavorite } from "@/contexts/favorite";
import { getClientApiUrl } from "@/lib/domain";
import { useTranslations } from "next-intl";
import useSWR from "swr";
import { FavoriteCard } from "./favorite-card";
import { HomeSection } from "./section";

export function FavoritesSection() {
  const t = useTranslations("Home.favorites");
  const { favorites, hydrated } = useFavorite();
  // Sorted so the key, hence the request, only changes with the set itself.
  const ids = [...favorites].sort((a, b) => a - b).join(",");
  const { data, error, isLoading, mutate } = useSWR(
    hydrated && ids ? `${getClientApiUrl()}/servers/paginate?page=1&limit=${MAX_FAVORITES}&ids=${ids}` : null,
    async (url) => toRankingPage(await fetcher(url)),
    { keepPreviousData: true }
  );

  if (!hydrated || favorites.length === 0) return null;
  // Removing a heart drops the card at once, without waiting for the next answer.
  const rows = (data?.rows ?? []).filter((row) => favorites.includes(row.id));

  return (
    <HomeSection title={t("title")}>
      {error && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p className="text-ink-muted">{t("error")}</p>
          <BlockButton size="sm" variant="stone" onClick={() => void mutate()}>
            {t("retry")}
          </BlockButton>
        </div>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading && rows.length === 0
          ? favorites.map((id) => (
              <li key={id}>
                <Skeleton className="h-52 w-full rounded-lg" />
              </li>
            ))
          : rows.map((row) => <FavoriteCard key={row.id} row={row} />)}
      </ul>
    </HomeSection>
  );
}
