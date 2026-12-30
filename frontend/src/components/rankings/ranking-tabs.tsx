import { useTranslations } from "next-intl";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { RANKING_SORTS, type RankingSort } from "@/http/rankings";
import { Link } from "@/i18n/navigation";

/** Links to the five rankings, keeping the current filters. */
export function RankingTabs({ sort, query }: Readonly<{ sort: RankingSort; query: string }>) {
  const t = useTranslations("Rankings");

  return (
    <nav aria-label={t("eyebrow")} className="overflow-x-auto max-sm:-mx-4 max-sm:px-4 [scrollbar-width:none]">
      <BlockButtonGroup className="w-max min-w-full flex-nowrap py-1.5">
        {RANKING_SORTS.map((item) => (
          <BlockButton key={item} asChild size="sm" variant="stone">
            <Link
              // A filtered address is a new prefetch entry after every change.
              prefetch={query ? false : undefined}
              href={query ? `/rankings/${item}?${query}` : `/rankings/${item}`}
              aria-current={item === sort ? "page" : undefined}
            >
              {t(`sections.${item}.nav`)}
            </Link>
          </BlockButton>
        ))}
      </BlockButtonGroup>
    </nav>
  );
}
