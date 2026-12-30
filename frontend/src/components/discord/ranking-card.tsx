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
  "bg-[#ffc52b] text-[#3b2300] shadow-[inset_0_2px_#ffe79a,inset_0_-3px_#c47f00]",
  "bg-[#c6cbd3] text-[#10141c] shadow-[inset_0_2px_#f1f3f6,inset_0_-3px_#868d99]",
  "bg-[#d98a4e] text-[#3a1b05] shadow-[inset_0_2px_#f3bd91,inset_0_-3px_#96541f]",
];

export const RankingCard = ({ title, rows }: { title: string; rows: RankingCardRow[] }) => (
  <CardFrame>
    <span className="truncate text-[38px] leading-tight font-extrabold tracking-[-0.035em]">{title}</span>
    <ol className="flex flex-col gap-[13px]">
      {rows.map((row, index) => (
        <li key={row.id} className="flex items-center gap-4 text-[27px]">
          <span
            className={cn(
              "grid size-[38px] shrink-0 place-items-center rounded-lg border-4 border-[#020f2c] text-[19px] font-extrabold tabular-nums",
              BADGES[index] ?? BADGES[1]
            )}
          >
            {index + 1}
          </span>
          <ServerTile name={row.name} icon={row.icon} className="size-[46px] rounded-md text-xl" />
          <span className="w-[260px] shrink-0 truncate font-extrabold tracking-[-0.035em]">{row.name}</span>
          <div className="h-3 flex-1 overflow-hidden rounded-[2px] bg-[#1e1f22]">
            <div
              className="h-full bg-(--card-line) shadow-[inset_0_3px_rgba(255,255,255,0.35)]"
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
