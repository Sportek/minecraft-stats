import { cn } from "@/lib/utils";
import type { Server, ServerGrowthStat } from "@/types/server";
import { DateTimeFormatOptions, useFormatter, useTranslations } from "next-intl";
import { panelClass } from "./panel";

export function KeyFigures({ server, growthStat }: Readonly<{ server: Server; growthStat: ServerGrowthStat | null }>) {
  const t = useTranslations("Servers.figures");
  const format = useFormatter();
  const count = (value: number | null | undefined) => (value == null ? "—" : format.number(Math.round(value)));
  const date = (value: Date | null, options: DateTimeFormatOptions) =>
    value ? format.dateTime(new Date(value), { ...options, timeZone: "UTC" }) : undefined;
  const weekly = growthStat?.weeklyGrowth;

  const figures = [
    { label: t("record"), value: count(server.peakPlayerCount), note: date(server.peakPlayerAt, { dateStyle: "long" }) },
    { label: t("month"), value: count(growthStat?.lastMonthAverage), note: t("players") },
    {
      label: t("week"),
      value: count(growthStat?.lastWeekAverage),
      note: weekly == null ? undefined : (
        <>
          <b className={weekly < 0 ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}>
            {weekly < 0 ? "▼" : "▲"} {format.number(Math.abs(weekly), { maximumFractionDigits: 1 })} %
          </b>{" "}
          {t("overAWeek")}
        </>
      ),
    },
    {
      label: t("since"),
      value: date(server.createdAt, { month: "short", year: "numeric" }),
      note: date(server.createdAt, { day: "numeric", month: "long" }),
    },
  ];

  return (
    <dl className={cn(panelClass, "grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4")}>
      {figures.map((figure) => (
        <div key={figure.label} className="bg-tile px-4 py-3">
          <dt className="text-sm text-ink-muted">{figure.label}</dt>
          <dd className="text-2xl font-extrabold tracking-tight tabular-nums">{figure.value}</dd>
          <dd className="text-sm text-ink-muted">{figure.note}</dd>
        </div>
      ))}
    </dl>
  );
}
