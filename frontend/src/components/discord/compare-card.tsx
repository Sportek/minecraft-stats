import { cn } from "@/lib/utils";
import { CardFrame } from "./card-frame";
import { CompareChart } from "./compare-chart";
import { ServerTile } from "./server-tile";

const COLORS = ["text-(--card-value)", "text-(--card-second)"];
const LINES = ["text-(--card-line)", "text-(--card-second)"];

export interface CompareCardProps {
  period: string;
  from: number;
  to: number;
  servers: {
    name: string;
    icon: string | null;
    status: string;
    online: boolean;
    points: { time: number; players: number }[];
  }[];
  rows: { label: string; values: { text: string; best: boolean }[] }[];
}

export const CompareCard = ({ period, from, to, servers, rows }: CompareCardProps) => (
  <CardFrame>
    <div className="grid grid-cols-2 gap-6">
      {servers.map((server, index) => (
        <div key={index} className="flex min-w-0 items-center gap-4">
          <ServerTile name={server.name} icon={server.icon} className="size-16 text-2xl" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[34px] leading-tight font-extrabold tracking-[-0.035em]">{server.name}</span>
            <span className="flex items-center gap-2 text-lg text-[#a9afbc]">
              <span className={cn("h-[9px] w-[46px] shrink-0 rounded-[2px] bg-current", LINES[index])} />
              {!server.online && <span className="truncate font-bold text-[#ff8f8a]">{server.status}</span>}
            </span>
          </div>
        </div>
      ))}
    </div>
    <div className="flex flex-col gap-2">
      <span className="text-[21px] text-[#a9afbc]">{period}</span>
      <CompareChart
        from={from}
        to={to}
        series={servers.map(({ points }, index) => ({ points, className: LINES[index] }))}
      />
    </div>
    <div className="flex flex-col">
      {rows.map(({ label, values }) => (
        <div key={label} className="grid grid-cols-[1fr_180px_180px] items-center border-t border-[#3b3e45] py-[13px]">
          <span className="truncate text-[23px] text-[#a9afbc]">{label}</span>
          {values.map(({ text, best }, index) => (
            <span
              key={index}
              className={cn("text-right text-3xl font-extrabold tracking-[-0.03em] tabular-nums", best && COLORS[index])}
            >
              {text}
            </span>
          ))}
        </div>
      ))}
    </div>
  </CardFrame>
);
