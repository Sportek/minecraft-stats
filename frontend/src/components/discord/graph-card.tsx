import { CardFrame } from "./card-frame";
import { CardHeader } from "./card-header";
import { type CardStat, CardStats } from "./card-stats";
import { Sparkline } from "./sparkline";

export interface GraphCardProps {
  icon: string | null;
  name: string;
  period: string;
  values: number[];
  empty: string;
  stats: CardStat[];
}

export const GraphCard = ({ icon, name, period, values, empty, stats }: GraphCardProps) => (
  <CardFrame>
    <CardHeader name={name} icon={icon} subtitle={period} />
    {values.length > 1 ? (
      <Sparkline values={values} height={240} />
    ) : (
      <span className="text-2xl text-(--discord-muted)">{empty}</span>
    )}
    {stats.length > 0 && <CardStats stats={stats} />}
  </CardFrame>
);
