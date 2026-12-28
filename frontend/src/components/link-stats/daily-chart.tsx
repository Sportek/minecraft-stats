"use client";

import { Spinner } from "@/components/ui/spinner";
import type { LinkStats } from "@/types/link-page";
import type { AgCartesianChartOptions } from "ag-charts-community";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";

const AgCharts = dynamic(
  async () => {
    await import("@/lib/ag-charts");
    return (await import("ag-charts-react")).AgCharts;
  },
  { ssr: false, loading: () => <Spinner size="md" /> },
);

export function DailyChart({ series }: Readonly<{ series: LinkStats["series"] }>) {
  const t = useTranslations("LinkStats");
  const { resolvedTheme } = useTheme();
  const line = (yKey: "views" | "clicks", yName: string, color: string) => ({
    type: "line" as const,
    xKey: "time",
    yKey,
    yName,
    stroke: color,
    marker: { enabled: series.length === 1, fill: color },
  });

  const options: AgCartesianChartOptions = {
    theme: resolvedTheme === "dark" ? "ag-default-dark" : "ag-default",
    background: { fill: "transparent" },
    data: series.map((day) => ({ ...day, time: new Date(`${day.date}T00:00:00`) })),
    series: [line("views", t("viewsSeries"), "#1aa3ff"), line("clicks", t("clicksSeries"), "#ff9933")],
    axes: {
      x: { type: "time", position: "bottom", nice: false, label: { format: "%d/%m" } },
      y: { type: "number", position: "left" },
    },
    legend: { position: "bottom" },
  };

  return (
    <div className="h-72">
      <AgCharts options={options} />
    </div>
  );
}
