"use client";

import { betweenRuleClass, groupClass, ruleClass } from "@/components/serveur/page/panel";
import { PixelArrow } from "@/components/ui/pixel-arrow";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ServerEventSource, ServerEventStats, ServerEventType } from "@/types/server-event";
import { useFormatter, useTranslations } from "next-intl";
import { BarChart } from "./bar-chart";
import { toBuckets } from "./buckets";

const COLORS: Record<ServerEventType, string> = { copy: "var(--data)", website: "var(--chart-2)" };
const PLACES: ServerEventSource[] = ["server", "rankings", "creator", "home", "compare", "other"];
const cardClass = cn(groupClass, betweenRuleClass, "min-w-0 sm:px-5 sm:py-4");

interface ClicksProps {
  stats: ServerEventStats;
  days: number;
}

export function ClicksDashboard({ stats, days, websiteHref }: Readonly<ClicksProps & { websiteHref: string | null }>) {
  const t = useTranslations("ServerClicks");

  return (
    <>
      <div className="grid gap-8 sm:gap-5 lg:grid-cols-2">
        <EventCard type="copy" stats={stats} days={days} />
        {websiteHref === null ? (
          <EventCard type="website" stats={stats} days={days} />
        ) : (
          <section className={cardClass}>
            <EventTitle type="website" />
            <p className="mt-4 mb-1 text-sm text-ink-muted">{t("noWebsite")}</p>
            <Link href={websiteHref} className="text-sm font-bold underline underline-offset-4">
              {t("addWebsite")}
            </Link>
          </section>
        )}
      </div>
      <Places stats={stats} />
    </>
  );
}

function EventTitle({ type }: Readonly<{ type: ServerEventType }>) {
  const t = useTranslations("ServerClicks.types");

  return (
    <h2 className="flex items-center gap-2 text-base font-bold">
      <span aria-hidden="true" className="size-2.5 shrink-0" style={{ background: COLORS[type] }} />
      {t(type)}
    </h2>
  );
}

function EventCard({ type, stats, days }: Readonly<ClicksProps & { type: ServerEventType }>) {
  const t = useTranslations("ServerClicks");
  const format = useFormatter();
  const total = stats.totals[type];

  return (
    <section className={cardClass}>
      <EventTitle type={type} />
      <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{format.number(total)}</p>
      <p className="min-h-5 text-[13px]">
        {total === 0 ? (
          <span className="text-ink-muted">{t("none")}</span>
        ) : (
          <Change current={total} before={stats.previous?.[type]} days={days} />
        )}
      </p>
      <BarChart {...toBuckets(stats, type)} label={t(`types.${type}`)} color={COLORS[type]} />
    </section>
  );
}

function Change({ current, before, days }: Readonly<{ current: number; before: number | undefined; days: number }>) {
  const t = useTranslations("ServerClicks");
  const format = useFormatter();
  if (!before) return null;
  const ratio = current / before - 1;
  const isDown = ratio < 0;

  return (
    <>
      <span className={cn("font-bold", isDown ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}>
        <PixelArrow name={isDown ? "trend-down" : "trend-up"} className="mr-1 inline size-2" />
        <span className="sr-only">{isDown ? "−" : "+"}</span>
        {format.number(Math.abs(ratio), { style: "percent", maximumFractionDigits: 0 })}
      </span>{" "}
      <span className="text-ink-muted">{t("versusPrevious", { days })}</span>
    </>
  );
}

function Places({ stats }: Readonly<{ stats: ServerEventStats }>) {
  const t = useTranslations("ServerClicks");
  const format = useFormatter();
  const rows = PLACES.map((source) => ({ source, count: stats.sources.find((entry) => entry.source === source)?.copy ?? 0 }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <section className={cn(cardClass, ruleClass)}>
      <h2 className="text-base font-bold">{t("placesTitle")}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">{t("placesEmpty")}</p>
      ) : (
        <ul className="mt-3.5 grid gap-3">
          {rows.map((row) => (
            <li key={row.source} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 text-sm sm:grid-cols-[150px_minmax(0,1fr)_52px]">
              <span>{t(`places.${row.source}`)}</span>
              <b className="text-right tabular-nums sm:order-last">{format.number(row.count)}</b>
              <span aria-hidden="true" className="col-span-full h-2.5 bg-panel sm:col-span-1">
                <span className="block h-full bg-data" style={{ width: `${(row.count / rows[0].count) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
