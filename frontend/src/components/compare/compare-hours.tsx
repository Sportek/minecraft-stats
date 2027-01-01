"use client";

import { useLocalFormatter } from "@/components/chart/use-local-formatter";
import { groupClass, ruleClass } from "@/components/serveur/page/panel";
import { buildDay } from "@/components/serveur/page/week-grid";
import { BlockButton } from "@/components/ui/block-button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { useCompareHours } from "./use-compare-stats";

/** One strip of hours per server, shaded between its own quietest and busiest ones. */
export function CompareHours({ servers, colors }: Readonly<{ servers: Server[]; colors: string[] }>) {
  const t = useTranslations("Compare.hours");
  const format = useLocalFormatter();
  const hours = useMediaQuery("(max-width: 639px)") ? 2 : 1;
  const { stats, retry } = useCompareHours(servers.map((server) => server.id));
  const hourLabel = (hour: number) => format.date(new Date(2024, 0, 1, hour % 24).getTime(), { hour: "numeric" });

  return (
    <section className={cn(ruleClass, "space-y-5 sm:space-y-3")}>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("title")}</h2>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      <div className={cn(groupClass, "space-y-4 sm:p-5")}>
        {retry && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p className="text-ink-muted">{t("error")}</p>
            <BlockButton variant="stone" size="sm" onClick={retry}>
              {t("retry")}
            </BlockButton>
          </div>
        )}
        {!stats && !retry && <div className="h-32 animate-pulse rounded-md bg-panel" />}
        {stats &&
          servers.map((server, index) => {
            const day = buildDay(stats.get(server.id) ?? [], hours);
            const known = day.filter((value) => value !== null);
            const lowest = Math.min(...known);
            const highest = Math.max(...known);
            const best = day.indexOf(highest);
            const emptyKey = known.length > 0 ? "noPlayers" : "empty";

            return (
              <div key={server.id} className="grid gap-x-4 gap-y-1 md:grid-cols-[10rem_1fr_11rem] md:items-center">
                <span className="truncate text-sm font-bold">{server.name}</span>
                <div aria-hidden="true" className="flex gap-0.5">
                  {day.map((value, slot) => (
                    <span
                      key={slot * hours}
                      title={value === null ? undefined : t("cell", { from: hourLabel(slot * hours), players: format.number(Math.round(value)) })}
                      className={cn("h-7 flex-1 rounded-[2px]", value === null && "bg-panel", slot === best && highest > 0 && "outline-2 outline-gold outline-solid")}
                      style={
                        value === null
                          ? undefined
                          : { background: colors[index], opacity: 0.15 + (0.85 * (value - lowest)) / (highest - lowest || 1) }
                      }
                    />
                  ))}
                </div>
                <span className="text-[13px] text-ink-muted">
                  {highest > 0
                    ? t("best", {
                        from: hourLabel(best * hours),
                        to: hourLabel((best + 1) * hours),
                        players: format.number(Math.round(highest)),
                      })
                    : t(emptyKey)}
                </span>
              </div>
            );
          })}
        {stats && (
          <div aria-hidden="true" className="flex justify-between text-xs text-ink-muted md:pr-48 md:pl-44">
            {[0, 6, 12, 18, 24].map((hour) => (
              <span key={hour}>{hourLabel(hour)}</span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
