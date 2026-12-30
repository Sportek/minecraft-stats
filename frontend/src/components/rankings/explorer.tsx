"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useRef, useState } from "react";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { PODIUM_SIZE, RANKING_LIMIT, type RankingSort } from "@/http/rankings";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Category, Language } from "@/types/server";
import { ActiveFilters, type FilterChip } from "./active-filters";
import { useCategoryLabel } from "./categories";
import { CategoryBar } from "./category-bar";
import { EDITION_LABELS, type Filters, NO_FILTERS, parseFilters, toggleId, toPageQuery } from "./filters";
import { LanguageFilter, useLanguageName } from "./language-filter";
import { Podium } from "./podium";
import { RankRow } from "./rank-row";
import { RankingPagination } from "./ranking-pagination";
import { RankingTabs } from "./ranking-tabs";
import { SearchBox } from "./search-box";
import type { RankingPage } from "./server-row";
import { useFilterOptions, useRanking } from "./use-ranking";

interface ExplorerProps {
  sort: RankingSort;
  initial: RankingPage | null;
  categories: Category[];
  languages: Language[];
}

const EDITIONS = [null, "java", "bedrock"] as const;

// Writing the history directly updates `useSearchParams` without asking the server for the page again.
const writeFilters = (filters: Filters, mode: "replaceState" | "pushState" = "replaceState") => {
  const query = toPageQuery(filters);
  window.history[mode](null, "", query ? `?${query}` : window.location.pathname);
};

function ExplorerView({ sort, initial, filters, ...options }: Readonly<ExplorerProps & { filters: Filters }>) {
  const categories = useFilterOptions("categories", options.categories);
  const languages = useFilterOptions("languages", options.languages);
  const t = useTranslations("Rankings");
  const categoryLabel = useCategoryLabel();
  const languageName = useLanguageName();
  const [areFiltersOpen, setAreFiltersOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const { result, hasFailed, isLoading, retry } = useRanking(sort, filters, initial);

  const update = (patch: Partial<Filters>) => writeFilters({ ...filters, page: 1, ...patch });
  const toggleCategory = (id: number) => update({ categoryIds: toggleId(filters.categoryIds, id) });
  const toggleLanguage = (id: number) => update({ languageIds: toggleId(filters.languageIds, id) });
  const clear = () => writeFilters(NO_FILTERS);
  const changePage = (page: number) => {
    writeFilters({ ...filters, page }, "pushState");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const chips: FilterChip[] = [
    ...categories
      .filter((category) => filters.categoryIds.includes(category.id))
      .map((category) => ({
        key: `category-${category.id}`,
        label: categoryLabel(category.name),
        onRemove: () => toggleCategory(category.id),
      })),
    ...languages
      .filter((language) => filters.languageIds.includes(language.id))
      .map((language) => ({
        key: `language-${language.id}`,
        label: languageName(language),
        onRemove: () => toggleLanguage(language.id),
      })),
  ];
  if (filters.edition) {
    chips.push({ key: "edition", label: EDITION_LABELS[filters.edition], onRemove: () => update({ edition: null }) });
  }
  if (filters.search) {
    chips.push({ key: "search", label: filters.search, onRemove: () => update({ search: "" }) });
  }

  const rows = result?.rows ?? [];
  const firstRank = result ? (result.page - 1) * RANKING_LIMIT + 1 : 1;
  const hasPodium = result?.page === 1 && rows.length >= PODIUM_SIZE;
  // Also true past the last page or for a filter on something that no longer exists.
  const isFiltered = toPageQuery(filters) !== "";
  const hiddenFilterCount = filters.languageIds.length + (filters.edition ? 1 : 0);

  return (
    <div ref={topRef} className="scroll-mt-20 space-y-3.5">
      <RankingTabs sort={sort} query={toPageQuery({ ...filters, page: 1 })} />

      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <SearchBox value={filters.search} onCommit={(search) => update({ search })} />
        <BlockButton
          size="sm"
          variant="stone"
          className="sm:hidden"
          aria-label={t("filters.more")}
          aria-expanded={areFiltersOpen}
          onClick={() => setAreFiltersOpen(!areFiltersOpen)}
        >
          <Image src="/images/icons/filters.webp" alt="" width={24} height={24} className="size-6" />
          {hiddenFilterCount > 0 && hiddenFilterCount}
        </BlockButton>
        <div className={cn("flex flex-wrap items-start gap-3 max-sm:w-full max-sm:justify-between", !areFiltersOpen && "max-sm:hidden")}>
          <BlockButtonGroup aria-label={t("filters.edition")} className="gap-1.5">
            {EDITIONS.map((edition) => (
              <BlockButton
                key={edition ?? "all"}
                size="sm"
                variant="stone"
                aria-pressed={filters.edition === edition}
                onClick={() => update({ edition })}
              >
                {edition ? EDITION_LABELS[edition] : t("filters.allEditions")}
              </BlockButton>
            ))}
          </BlockButtonGroup>
          <LanguageFilter languages={languages} selectedIds={filters.languageIds} onToggle={toggleLanguage} />
        </div>
      </div>

      <CategoryBar categories={categories} selectedIds={filters.categoryIds} onToggle={toggleCategory} />

      {result && <ActiveFilters total={result.total} chips={chips} onClear={clear} />}

      {hasFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-4">
          <p className="font-semibold">{t("error")}</p>
          <BlockButton size="sm" variant="stone" onClick={retry}>
            {t("retry")}
          </BlockButton>
        </div>
      )}

      <div aria-busy={isLoading} className={cn("@container transition-opacity", isLoading && "opacity-60")}>
        {result && rows.length === 0 && (
          <div className="grid justify-items-center gap-2 rounded-lg border border-line px-5 py-11 text-center">
            <Image src="/images/icons/search.webp" alt="" width={56} height={56} className="size-14" />
            <p className="text-xl font-bold">{isFiltered ? t("empty.title") : t(`sections.${sort}.empty`)}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {isFiltered && (
                <BlockButton variant="stone" size="sm" onClick={clear}>
                  {t("empty.clear")}
                </BlockButton>
              )}
              <BlockButton asChild size="sm">
                <Link href="/account/add-server">{t("empty.addServer")}</Link>
              </BlockButton>
            </div>
          </div>
        )}

        {hasPodium && <Podium rows={rows.slice(0, PODIUM_SIZE)} sort={sort} className="@min-[760px]:hidden" />}

        {rows.length > 0 && (
          <ol
            start={firstRank}
            className={cn(
              "overflow-hidden rounded-lg border border-line",
              hasPodium && "@max-[760px]:rounded-t-none @max-[760px]:border-t-[3px] @max-[760px]:border-t-navy"
            )}
          >
            {rows.map((row, i) => (
              <RankRow
                key={row.id}
                rank={firstRank + i}
                row={row}
                sort={sort}
                className={cn(
                  hasPodium && i < PODIUM_SIZE && "@max-[760px]:hidden",
                  hasPodium && i === PODIUM_SIZE && "@max-[760px]:border-t-0"
                )}
              />
            ))}
          </ol>
        )}
      </div>

      {result && <RankingPagination page={result.page} lastPage={result.lastPage} onChange={changePage} />}
    </div>
  );
}

function UrlExplorer(props: Readonly<ExplorerProps>) {
  const searchParams = useSearchParams();
  return <ExplorerView {...props} filters={parseFilters(new URLSearchParams(searchParams.toString()))} />;
}

/** The static page holds the unfiltered ranking; the filters of the address apply once in the browser. */
export function RankingExplorer(props: Readonly<ExplorerProps>) {
  return (
    <Suspense fallback={<ExplorerView {...props} filters={NO_FILTERS} />}>
      <UrlExplorer {...props} />
    </Suspense>
  );
}
