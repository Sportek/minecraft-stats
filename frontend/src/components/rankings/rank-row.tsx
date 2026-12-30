import { useFormatter, useTranslations } from "next-intl";
import ServerImage from "@/components/serveur/card/server-image";
import ServerLanguages from "@/components/serveur/card/server-languages";
import type { RankingSort } from "@/http/rankings";
import { cn } from "@/lib/utils";
import { CopyAddress } from "./copy-address";
import { buildMetric } from "./metric";
import { ServerName } from "./server-name";
import type { ServerRow } from "./server-row";
import { ServerTags } from "./server-tags";
import { Sparkline } from "./sparkline";
import { Growth, Offline, positiveClass, negativeClass } from "./values";

const medalClasses = [
  "bg-[#f2ae00] shadow-[inset_0_3px_#ffd55c,inset_0_-4px_#c98a00]",
  "bg-[#c2cad6] shadow-[inset_0_3px_#eaeef4,inset_0_-4px_#929dae]",
  "bg-[#db8459] shadow-[inset_0_3px_#f2ae8b,inset_0_-4px_#ae5b34]",
];

function Rank({ rank }: Readonly<{ rank: number }>) {
  const medal = medalClasses[rank - 1];

  return (
    <span
      className={cn(
        "grid h-[34px] min-w-[34px] place-items-center justify-self-center px-0.5 text-[17px] font-extrabold tabular-nums @max-[760px]:h-[30px] @max-[760px]:min-w-[30px] @max-[760px]:text-[15px]",
        medal ? `rounded-[5px] border-2 border-[#03205c] pb-px text-[#03205c] ${medal}` : "text-ink-muted"
      )}
    >
      {rank}
    </span>
  );
}

interface RankRowProps {
  rank: number;
  row: ServerRow;
  sort: RankingSort;
  className?: string;
}

export function RankRow({ rank, row, sort, className }: Readonly<RankRowProps>) {
  const t = useTranslations("Rankings");
  const format = useFormatter();
  const metric = buildMetric(sort, row, format, t);

  return (
    <li
      className={cn(
        "relative isolate grid min-h-[68px] grid-cols-[42px_40px_minmax(0,1fr)_250px_150px_92px_126px] items-center gap-3.5 border-t border-line px-4.5 py-2.5 first:border-t-0 hover:bg-tile",
        "@max-[1080px]:grid-cols-[42px_40px_minmax(0,1fr)_150px_126px] @max-[760px]:min-h-[57px] @max-[760px]:grid-cols-[30px_36px_minmax(0,1fr)_auto] @max-[760px]:gap-2.5 @max-[760px]:px-3",
        className
      )}
    >
      <Rank rank={rank} />
      <ServerImage
        imageUrl={row.imageUrl}
        name={row.name}
        className={cn("size-10 @max-[760px]:size-9", row.players === null && "opacity-60 grayscale")}
      />
      <div className="grid min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <ServerName row={row} className="text-[17px] @max-[760px]:text-base" />
          <ServerLanguages languages={row.languages} max={1} className="relative z-10 shrink-0" />
        </div>
        <CopyAddress address={row.address} className="@max-[760px]:hidden" />
      </div>
      <ServerTags row={row} className="@max-[1080px]:hidden" />
      <Sparkline series={row.series} label={t("row.chart")} className="@max-[760px]:hidden" />
      <span className="justify-self-end text-[13.5px] whitespace-nowrap text-ink-muted @max-[1080px]:hidden">
        {sort !== "votes" && (
          <>
            <b className="font-bold text-ink">{format.number(row.votes, { notation: "compact" })}</b>{" "}
            {t("row.votes", { count: row.votes })}
          </>
        )}
      </span>
      <div className="grid justify-items-end gap-1 text-right whitespace-nowrap">
        {metric.value === null ? (
          <Offline />
        ) : (
          <>
            <b
              className={cn(
                "text-[21px] leading-none font-extrabold tracking-tight tabular-nums @max-[760px]:text-lg",
                metric.positive !== undefined && (metric.positive ? positiveClass : negativeClass)
              )}
            >
              {metric.value}
            </b>
            {sort === "players" ? (
              <Growth value={row.monthlyGrowth} />
            ) : (
              <span className="text-[13px] leading-tight text-ink-muted">{metric.detail}</span>
            )}
          </>
        )}
      </div>
    </li>
  );
}
