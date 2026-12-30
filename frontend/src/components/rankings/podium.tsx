import { useFormatter, useTranslations } from "next-intl";
import ServerImage from "@/components/serveur/card/server-image";
import type { RankingSort } from "@/http/rankings";
import { cn } from "@/lib/utils";
import { buildMetric } from "./metric";
import { ServerName } from "./server-name";
import type { ServerRow } from "./server-row";
import { Offline } from "./values";

const steps = [
  {
    order: "order-2",
    value: "text-[22px]",
    image: "size-12",
    block: "h-[104px] rounded-t-md text-[52px] bg-[#f2ae00] shadow-[inset_0_11px_#ffd55c,inset_0_-5px_#c98a00]",
  },
  {
    order: "order-1",
    value: "text-lg",
    image: "size-10",
    block: "h-[74px] rounded-tl-md text-[38px] -mr-[3px] w-[calc(100%+3px)] bg-[#c2cad6] shadow-[inset_0_11px_#eaeef4,inset_0_-5px_#929dae]",
  },
  {
    order: "order-3",
    value: "text-lg",
    image: "size-10",
    block: "h-[54px] rounded-tr-md text-[28px] -ml-[3px] w-[calc(100%+3px)] bg-[#db8459] shadow-[inset_0_11px_#f2ae8b,inset_0_-5px_#ae5b34]",
  },
];

/** Top three of a ranking, for narrow screens. */
export function Podium({ rows, sort, className }: Readonly<{ rows: ServerRow[]; sort: RankingSort; className?: string }>) {
  const t = useTranslations("Rankings");
  const format = useFormatter();

  return (
    <ol className={cn("grid grid-cols-3 items-end", className)}>
      {rows.map((row, i) => {
        const step = steps[i];
        const metric = buildMetric(sort, row, format, t);

        return (
          <li key={row.id} className={cn("relative isolate grid min-w-0 justify-items-center text-center", step.order)}>
            <div className="grid max-w-full min-w-0 justify-items-center gap-0.5 px-1">
              <ServerName row={row} className="max-w-full text-[14.5px]" />
              {metric.value === null ? (
                <Offline />
              ) : (
                <b className={cn("leading-tight font-extrabold tracking-tight tabular-nums", step.value)}>{metric.value}</b>
              )}
              {metric.caption && <small className="text-xs text-ink-muted">{metric.caption}</small>}
              <ServerImage imageUrl={row.imageUrl} name={row.name} className={cn("mt-2.5", step.image)} />
            </div>
            <div
              aria-hidden="true"
              className={cn(
                "grid w-full place-items-center border-[3px] border-b-0 border-[#03205c] pt-2 font-extrabold text-[#03205c]",
                step.block
              )}
            >
              {i + 1}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
