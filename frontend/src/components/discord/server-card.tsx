import ServerCategories from "@/components/serveur/card/server-category";
import { cn } from "@/lib/utils";
import type { Category, Server } from "@/types/server";
import { CardFrame } from "./card-frame";
import { ServerTile } from "./server-tile";
import { Sparkline } from "./sparkline";

export interface ServerCardProps {
  logo: string;
  icon: string | null;
  server: Pick<Server, "name" | "version" | "type">;
  categories: Category[];
  online: boolean;
  history: number[];
  labels: { status: string; players: string; lastDay: string };
  stats: { label: string; value: string; positive?: boolean }[];
  playerCount: string | null;
}

export const ServerCard = ({ logo, icon, server, categories, online, history, labels, stats, playerCount }: ServerCardProps) => (
  <CardFrame logo={logo}>
    <div className="flex items-center gap-5">
      <ServerTile name={server.name} icon={icon} className="h-20 w-20 text-3xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="truncate text-4xl font-extrabold tracking-tight">{server.name}</span>
        <div className="flex items-center gap-3 text-lg text-muted-foreground">
          <span className={cn("h-3 w-3 shrink-0 rounded-full", online ? "bg-success" : "bg-muted-foreground/50")} />
          {labels.status}
          <ServerCategories categories={categories} version={server.version ?? undefined} type={server.type} />
        </div>
      </div>
      {playerCount && (
        <div className="flex shrink-0 flex-col items-end">
          <span className="text-5xl font-extrabold tabular-nums text-accent">{playerCount}</span>
          <span className="text-lg text-muted-foreground">{labels.players}</span>
        </div>
      )}
    </div>
    {history.length > 1 && (
      <div className="flex flex-col gap-3">
        <span className="text-base text-muted-foreground">{labels.lastDay}</span>
        <Sparkline values={history} />
      </div>
    )}
    <div className="flex gap-3">
      {stats.map(({ label, value, positive }) => (
        <div key={label} className="flex flex-1 flex-col gap-1 rounded-lg border border-border bg-card p-4">
          <span className="text-base text-muted-foreground">{label}</span>
          <span className={cn("text-3xl font-bold tabular-nums", positive && "text-success")}>{value}</span>
        </div>
      ))}
    </div>
  </CardFrame>
);
