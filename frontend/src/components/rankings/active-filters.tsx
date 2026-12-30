import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { focusClass } from "@/components/header/menu";
import { cn } from "@/lib/utils";

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFiltersProps {
  total: number;
  chips: FilterChip[];
  onClear: () => void;
}

export function ActiveFilters({ total, chips, onClear }: Readonly<ActiveFiltersProps>) {
  const t = useTranslations("Rankings.filters");

  return (
    <div className="flex min-h-9.5 flex-wrap items-center gap-2 text-[15px]">
      <p role="status" className="mr-1.5 text-[17px] font-bold">
        {t("count", { count: total })}
      </p>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={t("remove", { name: chip.label })}
          className={cn(
            "inline-flex max-w-full cursor-pointer items-center gap-2 rounded-[5px] border border-line px-2.5 py-1.5 text-sm font-semibold hover:border-data",
            focusClass
          )}
        >
          <span className="truncate">{chip.label}</span>
          <X aria-hidden="true" className="size-3 shrink-0 text-ink-muted" />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={onClear} className={cn("cursor-pointer px-1 text-sm font-semibold underline", focusClass)}>
          {t("clear")}
        </button>
      )}
    </div>
  );
}
