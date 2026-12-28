"use client";

import DashboardStatTile from "@/components/account/dashboard-stat-tile";
import { DailyChart } from "@/components/link-stats/daily-chart";
import type { LinkCounts, LinkStats } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";

type Breakdown = LinkStats["sources"];

const rateOf = ({ views, clicks }: LinkCounts) => (views ? clicks / views : 0);

function Panel({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Bars({ rows }: Readonly<{ rows: { key: string; label: string; value: string; share: number }[] }>) {
  const t = useTranslations("LinkStats");
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{t("empty")}</p>;

  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-col gap-1 text-sm">
          <span className="flex justify-between gap-3">
            <span className="truncate">{row.label}</span>
            <span className="font-semibold">{row.value}</span>
          </span>
          <span className="h-1.5 rounded-full bg-secondary">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${row.share * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Dashboard({ stats }: Readonly<{ stats: LinkStats }>) {
  const t = useTranslations("LinkStats");
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const signedPercent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  });
  const signed = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const regions = new Intl.DisplayNames(locale, { type: "region" });
  const { totals, previous, sources } = stats;
  const top = sources.find((source) => source.views > 0);

  const tile = (value: React.ReactNode, detail: string | null) => (
    <>
      {value}
      {detail && <span className="mt-1 block text-xs font-medium text-muted-foreground">{detail}</span>}
    </>
  );
  const change = (current: number, before: number | undefined) =>
    before ? t("versusPrevious", { delta: signedPercent.format(current / before - 1) }) : null;
  const rateChange = previous?.views
    ? t("versusPrevious", {
        delta: t("points", { value: signed.format((rateOf(totals) - rateOf(previous)) * 100) }),
      })
    : null;

  const sourceName = (value: string) => {
    if (value === "direct") return t("direct");
    if (value === "other") return t("other");
    return `?src=${value}`;
  };
  const topName = (value: string) => (value === "direct" || value === "other" ? sourceName(value) : value);
  const countryName = (code: string) => (code === "unknown" ? t("unknown") : (regions.of(code) ?? code));
  const shares = (rows: Breakdown, label: (value: string) => string) =>
    rows.slice(0, 8).map((row) => {
      const share = totals.views ? Math.min(row.views / totals.views, 1) : 0;
      return { key: row.value, label: label(row.value), value: percent.format(share), share };
    });
  const mostClicks = stats.links[0]?.clicks ?? 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <DashboardStatTile
          label={t("views")}
          value={tile(number.format(totals.views), change(totals.views, previous?.views))}
        />
        <DashboardStatTile
          label={t("clicks")}
          value={tile(number.format(totals.clicks), change(totals.clicks, previous?.clicks))}
        />
        <DashboardStatTile label={t("rate")} value={tile(percent.format(rateOf(totals)), rateChange)} />
        <DashboardStatTile
          label={t("topSource")}
          value={tile(
            top ? <span className="block truncate">{topName(top.value)}</span> : "—",
            top ? t("shareOfViews", { share: percent.format(top.views / totals.views) }) : null,
          )}
        />
      </div>

      <Panel title={t("perDay")}>
        <DailyChart series={stats.series} />
      </Panel>

      <Panel title={t("sourcesTitle")}>
        {sources.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">{t("source")}</th>
                  <th className="pb-2 text-right font-medium">{t("viewsSeries")}</th>
                  <th className="pb-2 text-right font-medium">{t("clicksSeries")}</th>
                  <th className="pb-2 text-right font-medium">{t("rateShort")}</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.value} className="border-t border-border">
                    <td className="break-all py-2 pr-3">{sourceName(source.value)}</td>
                    <td className="py-2 text-right">{number.format(source.views)}</td>
                    <td className="py-2 text-right">{number.format(source.clicks)}</td>
                    <td className="py-2 text-right">{source.views ? percent.format(rateOf(source)) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title={t("topLinks")}>
          <Bars
            rows={stats.links.map((link) => ({
              key: `${link.blockId}:${link.itemId}`,
              label: link.context ? `${link.context} · ${link.label}` : link.label,
              value: number.format(link.clicks),
              share: link.clicks / mostClicks,
            }))}
          />
        </Panel>
        <Panel title={t("countries")}>
          <Bars rows={shares(stats.countries, countryName)} />
        </Panel>
        <Panel title={t("devices")}>
          <Bars rows={shares(stats.devices, (device) => t(device as "mobile" | "desktop" | "tablet"))} />
        </Panel>
      </div>
    </>
  );
}
