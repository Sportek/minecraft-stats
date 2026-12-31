"use client";

import { TimeChart } from "@/components/chart/time-chart";
import { DAY } from "@/components/stats/period";
import type { LinkStats } from "@/types/link-page";
import { useTranslations } from "next-intl";

const COLORS = { views: "var(--data)", clicks: "var(--medal-gold)" };

export function DailyChart({ series }: Readonly<{ series: LinkStats["series"] }>) {
  const t = useTranslations("LinkStats");
  const times = series.map((day) => new Date(`${day.date}T00:00:00Z`).getTime());
  const lines = (["views", "clicks"] as const).map((key) => ({
    id: key,
    label: t(`${key}Series`),
    color: COLORS[key],
    points: series.map((day, index) => ({ time: times[index], value: day[key], peak: day[key] })),
  }));

  return (
    <>
      <ul className="mb-2 flex gap-4 text-sm font-bold">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5" style={{ background: line.color }} />
            {line.label}
          </li>
        ))}
      </ul>
      <TimeChart series={lines} from={times[0]} to={times[times.length - 1]} bucketMs={DAY} isLive={false} />
    </>
  );
}
