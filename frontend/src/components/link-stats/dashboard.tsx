"use client";

import { groupClass, ruleClass } from "@/components/serveur/page/panel";
import { FramedPage } from "@/components/link-editor/preview";
import { ClickTags } from "@/components/link-stats/click-tags";
import { DailyChart } from "@/components/link-stats/daily-chart";
import { cn } from "@/lib/utils";
import type { LinkCounts, LinkStats, OwnedLinkPage } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";

type Breakdown = LinkStats["sources"];

const rateOf = ({ views, clicks }: LinkCounts) => (views ? clicks / views : 0);

function Panel({ title, className, children }: Readonly<{ title: string; className?: string; children: React.ReactNode }>) {
  return (
    <section className={cn(groupClass, className, "sm:p-4")}>
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Tile({
  label,
  value,
  detail,
  className,
}: Readonly<{ label: string; value: string; detail: string | null; className: string }>) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 rounded-md border-2 border-navy p-3 shadow-[inset_0_3px_0_rgb(255_255_255/0.25),inset_0_-6px_0_rgb(0_0_0/0.2)] sm:p-4", className)}>
      <span className="text-xs font-bold">{label}</span>
      <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{value}</span>
      {detail && <span className="text-xs font-medium">{detail}</span>}
    </div>
  );
}

function Bars({ rows }: Readonly<{ rows: { key: string; label: string; value: string; share: number }[] }>) {
  const t = useTranslations("LinkStats");
  if (rows.length === 0) return <p className="text-sm text-ink-muted">{t("empty")}</p>;

  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-col gap-1 text-sm">
          <span className="flex justify-between gap-3">
            <span className="truncate">{row.label}</span>
            <span className="font-semibold">{row.value}</span>
          </span>
          <span className="h-1.5 rounded-full bg-panel">
            <span className="block h-full rounded-full bg-data" style={{ width: `${row.share * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Dashboard({ page, stats }: Readonly<{ page: OwnedLinkPage; stats: LinkStats }>) {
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
  const blocks = page.blocks.filter((block) => block.visible);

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
  const countryName = (code: string) => (code === "unknown" ? t("unknown") : (regions.of(code) ?? code));
  // Clicks on a button that is hidden or gone have no place on the page to be written on.
  const offPage = stats.links
    .filter((link) => !blocks.some((block) => block.id === link.blockId && (link.itemId === null || block.items.some((item) => item.id === link.itemId))))
    .slice(0, 8);
  const mostOffPage = offPage[0]?.clicks ?? 0;
  const shares = (rows: Breakdown, label: (value: string) => string) =>
    rows.slice(0, 8).map((row) => {
      const share = totals.views ? Math.min(row.views / totals.views, 1) : 0;
      return { key: row.value, label: label(row.value), value: percent.format(share), share };
    });

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 sm:gap-5 xl:grid-cols-[380px_minmax(0,1fr)] xl:items-start">
        <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3 max-xl:order-last">
          <ClickTags blocks={blocks} links={stats.links}>
            <FramedPage appearance={page} blocks={blocks} />
          </ClickTags>
          {offPage.length > 0 && (
            <Panel title={t("offPage")} className={ruleClass}>
              <Bars
                rows={offPage.map((link) => ({
                  key: `${link.blockId}:${link.itemId}`,
                  label: link.context ? `${link.context} · ${link.label}` : link.label,
                  value: number.format(link.clicks),
                  share: link.clicks / mostOffPage,
                }))}
              />
            </Panel>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Tile
              className="bg-(--block-blue) text-white"
              label={t("views")}
              value={number.format(totals.views)}
              detail={change(totals.views, previous?.views)}
            />
            <Tile
              className="bg-(--medal-gold) text-(--medal-gold-ink)"
              label={t("clicks")}
              value={number.format(totals.clicks)}
              detail={change(totals.clicks, previous?.clicks)}
            />
            <Tile
              className="bg-(--block-green) text-(--block-on-color)"
              label={t("rate")}
              value={percent.format(rateOf(totals))}
              detail={rateChange}
            />
          </div>

          <Panel title={t("sourcesTitle")}>
            {sources.length === 0 ? (
              <p className="text-sm text-ink-muted">{t("empty")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-ink-muted">
                    <tr>
                      <th className="pb-2 font-medium">{t("source")}</th>
                      <th className="pb-2 pl-3 text-right font-medium">{t("viewsSeries")}</th>
                      <th className="pb-2 pl-3 text-right font-medium">{t("clicksSeries")}</th>
                      <th className="pb-2 pl-3 text-right font-medium">{t("rateShort")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((source) => (
                      <tr key={source.value} className="border-t border-line">
                        <td className="break-all py-2 pr-3">{sourceName(source.value)}</td>
                        <td className="py-2 pl-3 text-right">{number.format(source.views)}</td>
                        <td className="py-2 pl-3 text-right">{number.format(source.clicks)}</td>
                        <td className="py-2 pl-3 text-right">{source.views ? percent.format(rateOf(source)) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <div className="grid gap-5 sm:grid-cols-2">
            <Panel title={t("countries")} className={ruleClass}>
              <Bars rows={shares(stats.countries, countryName)} />
            </Panel>
            <Panel title={t("devices")} className={ruleClass}>
              <Bars rows={shares(stats.devices, (device) => t(device as "mobile" | "desktop" | "tablet"))} />
            </Panel>
          </div>
        </div>
      </div>

      <Panel title={t("perDay")} className={ruleClass}>
        <DailyChart series={stats.series} />
      </Panel>
    </>
  );
}
