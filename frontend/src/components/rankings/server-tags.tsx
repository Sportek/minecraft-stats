import { cn } from "@/lib/utils";
import { useCategoryLabel } from "./categories";
import { EDITION_LABELS } from "./filters";
import type { ServerRow } from "./server-row";

const tagClass = "truncate rounded border border-line bg-page px-2 py-1.5 text-[13px] leading-none font-semibold text-ink-muted";

export function ServerTags({ row, className }: Readonly<{ row: ServerRow; className?: string }>) {
  const categoryLabel = useCategoryLabel();

  return (
    <div className={cn("flex min-w-0 gap-1.5", className)}>
      <span className={cn(tagClass, "shrink-0")}>
        <b className="font-bold text-ink">{EDITION_LABELS[row.type]}</b>
        {row.version && ` ${row.version}`}
      </span>
      {row.category && <span className={tagClass}>{categoryLabel(row.category)}</span>}
    </div>
  );
}
