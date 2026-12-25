import { cn } from "@/lib/utils";
import { CardFrame } from "./card-frame";
import { CompareChart } from "./compare-chart";
import { ServerTile } from "./server-tile";

const COLORS = ["text-accent", "text-orange-400"];

export interface CompareCardProps {
  logo: string;
  period: string;
  locale: string;
  from: number;
  to: number;
  servers: {
    name: string;
    icon: string | null;
    status: string;
    points: { time: number; players: number }[];
  }[];
  rows: { label: string; values: { text: string; best: boolean }[] }[];
}

export const CompareCard = ({ logo, period, locale, from, to, servers, rows }: CompareCardProps) => (
  <CardFrame logo={logo}>
    <div className="flex gap-6">
      {servers.map((server, index) => (
        <div key={index} className="flex min-w-0 flex-1 items-center gap-4">
          <ServerTile name={server.name} icon={server.icon} className="h-16 w-16 text-2xl" />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-2xl font-extrabold tracking-tight">{server.name}</span>
            <span className="flex items-center gap-2 text-base text-muted-foreground">
              <span className={cn("h-1.5 w-6 shrink-0 rounded-full bg-current", COLORS[index])} />
              {server.status}
            </span>
          </div>
        </div>
      ))}
    </div>
    <div className="flex flex-col gap-3">
      <span className="text-base text-muted-foreground">{period}</span>
      <CompareChart
        from={from}
        to={to}
        locale={locale}
        series={servers.map(({ points }, index) => ({ points, className: COLORS[index] }))}
      />
    </div>
    <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card px-5">
      {rows.map(({ label, values }) => (
        <div key={label} className="flex items-center gap-4 py-3">
          <span className="flex-1 text-base text-muted-foreground">{label}</span>
          {values.map(({ text, best }, index) => (
            <span key={index} className={cn("w-40 text-right text-2xl font-bold tabular-nums", best && COLORS[index])}>
              {text}
            </span>
          ))}
        </div>
      ))}
    </div>
  </CardFrame>
);
