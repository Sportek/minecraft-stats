"use client";

import AdSlot from "@/components/ads/ad-slot";
import { SERIES_COLORS, StatsChart, toChartPoints } from "@/components/chart/stats-chart";
import { BlockButton } from "@/components/ui/block-button";
import { groupClass, ruleClass } from "@/components/serveur/page/panel";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import type { ServerData } from "@/types/server";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CompareHours } from "./compare-hours";
import { CompareTable } from "./compare-table";
import { ServerSlots } from "./server-slots";
import { useCompareHistory } from "./use-compare-stats";

export function CompareView({ entries }: Readonly<{ entries: Omit<ServerData, "stats">[] }>) {
  const t = useTranslations("Compare.view");
  const now = useNow();
  const servers = entries.map(({ server }) => server);
  const [focusedId, setFocusedId] = useState<number>();
  const history = useCompareHistory(servers.map((server) => server.id));

  return (
    <>
      <ServerSlots servers={servers} colors={SERIES_COLORS} now={now} focusedId={focusedId} onFocus={setFocusedId} />
      <section className={cn(groupClass, "sm:p-5")}>
        <h2 className="sr-only">{t("chart")}</h2>
        <StatsChart
          series={servers.map((server, index) => ({
            id: server.id,
            label: server.name,
            color: SERIES_COLORS[index],
            points: toChartPoints(history.stats?.get(server.id) ?? [], "average"),
          }))}
          focus={{ id: focusedId }}
          period={history.period}
          onPeriodChange={history.setPeriod}
          allowance={history.allowance}
          since={Math.min(...servers.map((server) => new Date(server.createdAt).getTime()))}
          isLoading={history.isLoading}
          onRetry={history.retry}
        />
      </section>
      <AdSlot placement="compare" />
      <section className={cn(ruleClass, "space-y-5 sm:space-y-3")}>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("table")}</h2>
        <CompareTable entries={entries} colors={SERIES_COLORS} now={now} />
      </section>
      <CompareHours servers={servers} colors={SERIES_COLORS} />
    </>
  );
}

export function CopyLinkButton() {
  const t = useTranslations("Compare.view");
  const [isCopied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <BlockButton variant="stone" size="sm" onClick={() => void copy()} aria-live="polite">
      {isCopied ? t("copied") : t("copy")}
    </BlockButton>
  );
}
