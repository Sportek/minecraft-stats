import { useTranslations } from "next-intl";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { getPageRange } from "@/components/ui/pagination";
import { PixelArrow } from "@/components/ui/pixel-arrow";

interface RankingPaginationProps {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}

export function RankingPagination({ page, lastPage, onChange }: Readonly<RankingPaginationProps>) {
  const t = useTranslations("Rankings.pagination");
  if (lastPage <= 1) return null;

  return (
    <nav aria-label={t("label")}>
      <BlockButtonGroup className="items-center justify-center">
        <BlockButton size="sm" variant="stone" iconOnly aria-label={t("previous")} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <PixelArrow name="arrow-left" />
        </BlockButton>
        {getPageRange(page, lastPage).map((item, i) =>
          item === "ellipsis" ? (
            <span key={`ellipsis-${i < 3 ? "start" : "end"}`} aria-hidden="true" className="px-1 font-bold text-ink-muted max-sm:hidden">
              …
            </span>
          ) : (
            <BlockButton
              key={item}
              size="sm"
              variant="stone"
              className="max-sm:hidden"
              aria-label={t("page", { page: item })}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onChange(item)}
            >
              {item}
            </BlockButton>
          )
        )}
        <span className="px-2 text-[15px] font-semibold sm:hidden">{t("position", { page, lastPage })}</span>
        <BlockButton size="sm" variant="stone" iconOnly aria-label={t("next")} disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          <PixelArrow name="arrow-right" />
        </BlockButton>
      </BlockButtonGroup>
    </nav>
  );
}
