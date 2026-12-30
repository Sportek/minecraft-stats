import { buildMetric } from "@/components/rankings/metric";
import { ServerName } from "@/components/rankings/server-name";
import type { ServerRow } from "@/components/rankings/server-row";
import { positiveClass } from "@/components/rankings/values";
import ServerImage from "@/components/serveur/card/server-image";
import type { RankingSort } from "@/http/rankings";
import { cn } from "@/lib/utils";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import { HomeSection } from "./section";

export type MoverList = { sort: Extract<RankingSort, "trending" | "newest" | "peak">; rows: ServerRow[] };

const ICONS = { trending: "increase", newest: "new", peak: "records" };

export async function Movers({ lists }: Readonly<{ lists: MoverList[] }>) {
  const [t, tRankings, format] = await Promise.all([getTranslations("Home.movers"), getTranslations("Rankings"), getFormatter()]);

  return (
    <HomeSection title={t("title")}>
      <div className="grid gap-3 md:grid-cols-3">
        {lists.map(({ sort, rows }) => (
          <div key={sort} className="rounded-lg border border-line bg-tile p-4">
            <h3 className="mb-2 flex items-center gap-2 text-base font-bold">
              <Image src={`/images/icons/${ICONS[sort]}.webp`} alt="" width={22} height={22} />
              {t(sort)}
            </h3>
            <ul>
              {rows.map((row) => {
                const metric = buildMetric(sort, row, format, tRankings);
                return (
                  <li key={row.id} className="relative isolate flex items-center gap-2.5 rounded py-1.5 hover:bg-panel">
                    <ServerImage imageUrl={row.imageUrl} name={row.name} className="size-7 shrink-0" />
                    <div className="grid min-w-0 flex-1">
                      <ServerName row={row} className="text-sm" />
                      <small className="truncate text-xs text-ink-muted">{metric.detail}</small>
                    </div>
                    <b className={cn("shrink-0 text-sm tabular-nums", sort === "trending" && positiveClass)}>{metric.value ?? "—"}</b>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </HomeSection>
  );
}
