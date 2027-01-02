import { CardFrame } from "./card-frame";
import { CardHeader } from "./card-header";
import { type CardStat, CardStats } from "./card-stats";
import { Sparkline } from "./sparkline";

export interface ServerCardProps {
  icon: string | null;
  name: string;
  online: boolean;
  history: number[];
  labels: { status: string; players: string };
  stats: CardStat[];
  playerCount: string | null;
}

export const ServerCard = ({ icon, name, online, history, labels, stats, playerCount }: ServerCardProps) => (
  <CardFrame>
    <CardHeader
      name={name}
      icon={icon}
      subtitle={
        <>
          {online && <span className="mr-[0.45em] inline-block size-[0.62em] rounded-[2px] bg-(--discord-online)" />}
          {labels.status}
        </>
      }
      value={playerCount ? { text: playerCount, label: labels.players } : null}
    />
    {history.length > 1 && <Sparkline values={history} />}
    <CardStats stats={stats} />
  </CardFrame>
);
