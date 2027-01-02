import { cn } from "@/lib/utils";
import type { Server, ServerGrowthStat } from "@/types/server";
import { Growth } from "@/components/rankings/values";
import { useLocalFormatter } from "@/components/chart/use-local-formatter";
import { useTranslations } from "next-intl";
import { groupClass } from "./panel";

export function KeyFigures({ server, growthStat }: Readonly<{ server: Server; growthStat: ServerGrowthStat | null }>) {
  const t = useTranslations("Servers.figures");
  const format = useLocalFormatter();
  const count = (value: number | null | undefined) => (value == null ? "—" : format.number(Math.round(value)));
  const date = (value: Date | null, options: Parameters<typeof format.date>[1]) =>
    value ? format.date(new Date(value).getTime(), options) : undefined;
  const weekly = growthStat?.weeklyGrowth;

  const figures = [
    { label: t("record"), value: count(server.peakPlayerCount), note: date(server.peakPlayerAt, { dateStyle: "long" }) },
    { label: t("month"), value: count(growthStat?.lastMonthAverage), note: t("players") },
    {
      label: t("week"),
      value: count(growthStat?.lastWeekAverage),
      note: weekly == null ? undefined : (
        <>
          <Growth value={weekly} title={t("overAWeek")} />{" "}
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
    <dl className={cn(groupClass, "grid grid-cols-2 max-sm:gap-x-5 max-sm:border-t-2 max-sm:border-line sm:gap-px sm:overflow-hidden sm:bg-line lg:grid-cols-4")}>
      {figures.map((figure) => (
        <div key={figure.label} className="max-sm:border-b max-sm:border-line max-sm:py-4.5 max-sm:[&:nth-last-child(-n+2)]:border-b-0 sm:bg-tile sm:px-4 sm:py-3">
          <dt className="text-sm text-ink-muted">{figure.label}</dt>
          <dd className="text-2xl font-extrabold tracking-tight tabular-nums">{figure.value}</dd>
          <dd className="text-sm text-ink-muted">{figure.note}</dd>
        </div>
      ))}
    </dl>
  );
}
