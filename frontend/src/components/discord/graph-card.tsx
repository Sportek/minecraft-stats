import { CardFrame } from "./card-frame";
import { ServerTile } from "./server-tile";
import { Sparkline } from "./sparkline";

export interface GraphCardProps {
  logo: string;
  icon: string | null;
  name: string;
  period: string;
  values: number[];
  empty: string;
  stats: { label: string; value: string }[];
}

export const GraphCard = ({ logo, icon, name, period, values, empty, stats }: GraphCardProps) => (
  <CardFrame logo={logo}>
    <div className="flex items-center gap-4">
      <ServerTile name={name} icon={icon} className="h-16 w-16 text-2xl" />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-3xl font-extrabold tracking-tight">{name}</span>
        <span className="text-lg text-muted-foreground">{period}</span>
      </div>
    </div>
    {values.length > 1 ? <Sparkline values={values} /> : <span className="text-lg text-muted-foreground">{empty}</span>}
    <div className="flex gap-3">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-1 flex-col gap-1 rounded-lg border border-border bg-card p-4">
          <span className="text-base text-muted-foreground">{label}</span>
          <span className="text-3xl font-bold tabular-nums">{value}</span>
        </div>
      ))}
    </div>
  </CardFrame>
);
