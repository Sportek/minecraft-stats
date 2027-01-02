"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useLocalFormatter } from "@/components/chart/use-local-formatter";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import type { ServerStat } from "@/types/server";
import { useTranslations } from "next-intl";
import { KeyboardEvent, useState } from "react";
import { groupClass, ruleClass } from "./panel";
import { buildWeek, shadeOf, summarizeWeek, WeekCell } from "./week-grid";

const SHADES = ["bg-data/10", "bg-data/30", "bg-data/50", "bg-data/75", "bg-data"];
const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

export const useDayName = () => {
  const format = useLocalFormatter();
  // 2024-01-01 is a Monday.
  return (day: number, weekday: "short" | "long") => format.date(new Date(2024, 0, 1 + day).getTime(), { weekday });
};

export function WhenToPlay({ stats, onRetry }: Readonly<{ stats: ServerStat[] | undefined; onRetry?: () => void }>) {
  const t = useTranslations("Servers.week");
  const now = useNow();

  return (
    <section className={cn(groupClass, ruleClass, "sm:p-5")}>
      <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <p className="text-sm text-ink-muted max-sm:mb-5">{t("subtitle")}</p>
      {stats && now !== null && <WeekMap stats={stats} now={now} />}
      {!stats && onRetry && (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <p className="text-ink-muted">{t("error")}</p>
          <BlockButton variant="stone" size="sm" onClick={onRetry}>
            {t("retry")}
          </BlockButton>
        </div>
      )}
      {(now === null || (!stats && !onRetry)) && <div className="mt-4 h-52 animate-pulse rounded-md bg-panel" />}
    </section>
  );
}

function WeekMap({ stats, now }: Readonly<{ stats: ServerStat[]; now: number }>) {
  const t = useTranslations("Servers.week");
  const format = useLocalFormatter();
  const dayName = useDayName();
  const hours = useMediaQuery("(max-width: 639px)") ? 2 : 1;
  const [active, setActive] = useState<{ day: number; column: number } | null>(null);
  const [isOpen, setOpen] = useState(false);

  const week = buildWeek(stats, hours);
  const summary = summarizeWeek(week);
  // Always read on the hourly grid, so phones and the FAQ name the same moment.
  const best = summarizeWeek(buildWeek(stats, 1))?.best;
  if (!summary || !best) {
    const hasReadings = week.some((day) => day.some((cell) => cell.value !== null));
    return <p className="mt-4 text-sm text-ink-muted">{t(hasReadings ? "noPlayers" : "empty")}</p>;
  }

  const columns = 24 / hours;
  const today = { day: (new Date(now).getDay() + 6) % 7, column: Math.floor(new Date(now).getHours() / hours) };
  const focused = active && active.column < columns ? active : today;
  const hovered = isOpen ? week[focused.day][focused.column] : null;

  const number = (value: number) => format.number(Math.round(value));
  const hourLabel = (hour: number) => format.date(new Date(2024, 0, 1, hour).getTime(), { hour: "numeric" });
  const describe = (cell: WeekCell) =>
    `${dayName(cell.day, "long")} ${hourLabel(cell.hour)}: ${cell.value === null ? t("noReading") : t("players", { count: number(cell.value) })}`;

  const show = (day: number, column: number) => {
    setActive({ day, column });
    setOpen(true);
  };

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const day = Math.max(0, Math.min(6, focused.day + arrow[0]));
    const column = Math.max(0, Math.min(columns - 1, focused.column + arrow[1]));
    show(day, column);
    event.currentTarget.querySelector<HTMLElement>(`[data-cell="${day}-${column}"]`)?.focus();
  };

  return (
    <div className="relative mt-4" onPointerLeave={(event) => event.pointerType !== "touch" && setOpen(false)}>
      <div role="grid" aria-label={t("title")} onKeyDown={move} onBlur={() => setOpen(false)} className="space-y-0.5">
        {week.map((cells, day) => (
          <div key={day} role="row" className="flex items-center gap-0.5">
            <span role="rowheader" className="w-9 shrink-0 text-xs text-ink-muted">
              {dayName(day, "short")}
            </span>
            {cells.map((cell, column) => {
              const isBest = cell.day === best.day && cell.hour <= best.hour && best.hour < cell.hour + hours;
              const isNow = day === today.day && column === today.column;
              return (
                <button
                  key={cell.hour}
                  type="button"
                  role="gridcell"
                  data-cell={`${day}-${column}`}
                  tabIndex={day === focused.day && column === focused.column ? 0 : -1}
                  aria-label={describe(cell)}
                  onPointerEnter={() => show(day, column)}
                  onFocus={() => show(day, column)}
                  onClick={() => show(day, column)}
                  className={cn(
                    "relative flex h-5 min-w-0 flex-1 items-center justify-center rounded-[2px] focus-visible:outline-2 focus-visible:outline-ink",
                    cell.value === null ? "bg-panel" : SHADES[shadeOf(cell.value, summary.lowest, summary.best.value, SHADES.length)],
                    isBest && "z-10 ring-2 ring-gold"
                  )}
                >
                  {isNow && <span aria-hidden="true" className="size-1.5 bg-white ring-2 ring-navy" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1 flex gap-0.5 pl-[38px] text-xs text-ink-muted">
        {Array.from({ length: columns }, (_, column) => (
          <span key={column} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">
            {column % (hours === 1 ? 3 : 2) === 0 ? hourLabel(column * hours) : ""}
          </span>
        ))}
      </div>

      {hovered && hovered.value !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 min-w-48 rounded-lg border border-line bg-tile px-3 py-2 text-sm shadow-lg"
          style={{
            left: `${((focused.column + 0.5) / columns) * 100}%`,
            top: focused.day * 22 + 26,
            transform: `translateX(-${((focused.column + 0.5) / columns) * 100}%)`,
          }}
        >
          <p className="text-ink-muted">
            {dayName(hovered.day, "long")}, {hourLabel(hovered.hour)}
          </p>
          <p className="text-2xl font-extrabold tabular-nums">{number(hovered.value)}</p>
          <p className="flex justify-between gap-4 border-t border-line pt-1">
            <span className="text-ink-muted">{t("vsAverage")}</span>
            <b>{format.number(hovered.value / (summary.average || 1) - 1, { style: "percent", signDisplay: "exceptZero" })}</b>
          </p>
          <p className="flex justify-between gap-4">
            <span className="text-ink-muted">{t("rank")}</span>
            <b>
              {summary.rankOf(hovered.value)} / {summary.total}
            </b>
          </p>
        </div>
      )}

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
        <span className="flex items-center gap-1">
          {t("quiet")}
          {SHADES.map((shade) => (
            <span key={shade} aria-hidden="true" className={cn("size-2.5 rounded-[2px]", shade)} />
          ))}
          {t("full")}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-[2px] ring-2 ring-gold" />
          {t("best", { day: dayName(best.day, "long"), hour: hourLabel(best.hour) })}
        </span>
      </p>
    </div>
  );
}
