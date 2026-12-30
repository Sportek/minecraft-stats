import type { CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/server";
import { categoryIcon, useCategoryLabel } from "./categories";

const SINGLE_ROW_MAX = 12;

interface CategoryBarProps {
  categories: Category[];
  selectedIds: number[];
  onToggle: (id: number) => void;
}

/** Inventory-like bar of the categories. */
export function CategoryBar({ categories, selectedIds, onToggle }: Readonly<CategoryBarProps>) {
  const t = useTranslations("Rankings.filters");
  const categoryLabel = useCategoryLabel();
  if (categories.length === 0) return null;

  // Oldest first, like the menus of the game; the catch-all one closes the bar.
  const sorted = [...categories].sort(
    (a, b) => Number(categoryIcon(a.name) === "others") - Number(categoryIcon(b.name) === "others") || a.id - b.id
  );

  const columns = sorted.length > SINGLE_ROW_MAX ? Math.ceil(sorted.length / 2) : sorted.length;

  return (
    <div
      role="group"
      aria-label={t("categories")}
      // Equal slots: a swiped row on phones, then one or two full rows.
      style={{ "--cols": columns, "--half": Math.ceil(sorted.length / 2) } as CSSProperties}
      className="flex gap-1 overflow-x-auto rounded-[7px] bg-navy p-1 [scrollbar-width:none] max-sm:-mx-4 max-sm:rounded-none max-sm:px-4 sm:grid sm:grid-cols-[repeat(var(--half),minmax(0,1fr))] xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
    >
      {sorted.map((category) => (
        <button
          key={category.id}
          type="button"
          aria-pressed={selectedIds.includes(category.id)}
          onClick={() => onToggle(category.id)}
          className={cn(
            "grid min-w-0 cursor-pointer content-start justify-items-center gap-1 rounded-[3px] px-1 pt-2.5 max-sm:w-24 max-sm:shrink-0 pb-3.5 text-[13px] leading-tight font-semibold",
            "bg-[#dde3ec] text-[#10141c] shadow-[inset_0_4px_#fff,inset_0_-5px_#a9b3c4] hover:bg-[#edf1f6]",
            "dark:bg-[color-mix(in_srgb,var(--navy),black_20%)] dark:text-[#fafafa] dark:shadow-[inset_0_4px_rgb(255_255_255/0.15),inset_0_-5px_rgb(0_0_0/0.4)] dark:hover:bg-navy",
            "aria-pressed:z-10 aria-pressed:bg-white aria-pressed:outline-4 aria-pressed:-outline-offset-4 aria-pressed:outline-gold dark:aria-pressed:bg-[color-mix(in_srgb,var(--navy),white_40%)]",
            "focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-(--block-focus)"
          )}
        >
          <Image src={`/images/icons/${categoryIcon(category.name)}.webp`} alt="" width={40} height={40} className="size-10 max-sm:size-8.5" />
          {categoryLabel(category.name)}
        </button>
      ))}
    </div>
  );
}
