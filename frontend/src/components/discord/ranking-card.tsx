import { cn } from "@/lib/utils";
import { CardFrame } from "./card-frame";
import { ServerTile } from "./server-tile";

export interface RankingCardRow {
  id: number;
  name: string;
  icon: string | null;
  value: string;
  share: number;
}

const BADGES = [
  "bg-(--medal-gold) text-(--medal-gold-ink) shadow-[inset_0_2px_var(--medal-gold-light),inset_0_-3px_var(--medal-gold-shade)]",
  "bg-(--medal-silver) text-(--medal-silver-ink) shadow-[inset_0_2px_var(--medal-silver-light),inset_0_-3px_var(--medal-silver-shade)]",
  "bg-(--medal-bronze) text-(--medal-bronze-ink) shadow-[inset_0_2px_var(--medal-bronze-light),inset_0_-3px_var(--medal-bronze-shade)]",
];

export const RankingCard = ({ title, rows, empty }: { title: string; rows: RankingCardRow[]; empty?: string }) => (
  <CardFrame>
    <span className="truncate text-[38px] leading-tight font-extrabold tracking-[-0.035em]">{title}</span>
    {rows.length === 0 && <span className="text-2xl text-(--discord-muted)">{empty}</span>}
    <ol className="flex flex-col gap-[13px]">
      {rows.map((row, index) => (
        <li key={row.id} className="flex items-center gap-4 text-[27px]">
          <span
            className={cn(
              "grid size-[38px] shrink-0 place-items-center rounded-lg border-4 border-navy text-[19px] font-extrabold tabular-nums",
              BADGES[index] ?? BADGES[1]
            )}
          >
            {index + 1}
          </span>
          <ServerTile name={row.name} icon={row.icon} className="size-[46px] rounded-md text-xl" />
          <span className="min-w-0 flex-1 truncate font-extrabold tracking-[-0.035em]">{row.name}</span>
          <div className="h-3 w-[200px] shrink-0 overflow-hidden rounded-[2px] bg-(--discord-track)">
            <div
              className="h-full bg-data shadow-[inset_0_3px_var(--discord-shine)]"
              style={{ width: `${row.share * 100}%` }}
            />
          </div>
          <span className="w-[120px] shrink-0 text-right font-extrabold tracking-[-0.03em] tabular-nums">
            {row.value}
          </span>
        </li>
      ))}
    </ol>
  </CardFrame>
);
