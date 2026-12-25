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

export const RankingCard = ({ logo, title, rows }: { logo: string; title: string; rows: RankingCardRow[] }) => (
  <CardFrame logo={logo}>
    <span className="text-3xl font-extrabold tracking-tight">{title}</span>
    <ol className="flex flex-col divide-y divide-border">
      {rows.map((row, index) => (
        <li key={row.id} className="flex items-center gap-4 py-3 text-xl">
          <span className={cn("w-8 shrink-0 font-bold tabular-nums", index < 3 ? "text-accent" : "text-muted-foreground")}>
            {index + 1}
          </span>
          <ServerTile name={row.name} icon={row.icon} className="h-10 w-10 text-lg" />
          <span className="w-52 shrink-0 truncate font-semibold">{row.name}</span>
          <div className="h-2 flex-1 rounded-full bg-secondary">
            <div className="h-full rounded-full bg-accent" style={{ width: `${row.share * 100}%` }} />
          </div>
          <span className="w-28 shrink-0 text-right font-bold tabular-nums">{row.value}</span>
        </li>
      ))}
    </ol>
  </CardFrame>
);
