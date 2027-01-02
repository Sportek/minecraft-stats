"use client";

import { useCategoryLabel } from "@/components/rankings/categories";
import { EDITION_LABELS } from "@/components/rankings/filters";
import { versionRange } from "@/components/rankings/server-row";
import { Growth, Offline } from "@/components/rankings/values";
import { groupClass, linkClass } from "@/components/serveur/page/panel";
import ServerImage from "@/components/serveur/card/server-image";
import VoteButton from "@/components/serveur/vote-button";
import { getServerRanks } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import type { ServerData } from "@/types/server";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";
import useSWR from "swr";

interface Row {
  label: string;
  cells: ReactNode[];
  /** Figures to rank: the highest one gets the trophy. */
  scores?: (number | null | undefined)[];
  /** Draws each score against the highest one. */
  hasBars?: boolean;
  notes?: (string | undefined)[];
}

interface CompareTableProps {
  entries: Omit<ServerData, "stats">[];
  colors: string[];
  now: number | null;
}

export function CompareTable({ entries, colors, now }: Readonly<CompareTableProps>) {
  const t = useTranslations("Compare.table");
  const format = useFormatter();
  const categoryLabel = useCategoryLabel();
  const ids = entries.map(({ server }) => server.id);
  const { data: ranks, mutate } = useSWR(["compare-ranks", ids.join()], () => Promise.all(ids.map((id) => getServerRanks(id))));

  const number = (value: number | null | undefined) => (value == null ? "—" : format.number(Math.round(value)));
  const players = entries.map(({ server }) =>
    now === null || isRecentlyPinged(server.lastStatsAt, now) ? server.lastPlayerCount : null
  );
  const monthly = entries.map((_, column) => ranks?.[column]?.votes.count);
  const averages = entries.map(({ growthStat }) => growthStat?.lastMonthAverage);
  const records = entries.map(({ server }) => server.peakPlayerCount);
  const weekly = entries.map(({ growthStat }) => growthStat?.weeklyGrowth);
  const trends = entries.map(({ growthStat }) => growthStat?.monthlyGrowth);

  const rows: Row[] = [
    { label: t("players"), hasBars: true, scores: players, cells: players.map((value, column) => (value === null ? <Offline key={ids[column]} /> : number(value))) },
    { label: t("average"), hasBars: true, scores: averages, cells: averages.map(number) },
    {
      label: t("record"),
      hasBars: true,
      scores: records,
      cells: records.map(number),
      notes: entries.map(({ server }) =>
        server.peakPlayerAt ? format.dateTime(new Date(server.peakPlayerAt), { dateStyle: "medium" }) : undefined
      ),
    },
    { label: t("week"), scores: weekly, cells: weekly.map((value, column) => <Growth key={ids[column]} value={value ?? null} title={t("week")} />) },
    { label: t("month"), scores: trends, cells: trends.map((value, column) => <Growth key={ids[column]} value={value ?? null} />) },
    { label: t("votes"), hasBars: true, scores: monthly, cells: monthly.map(number) },
    {
      label: t("version"),
      cells: entries.map(({ server }) => [EDITION_LABELS[server.type], versionRange(server.version)].filter(Boolean).join(" ")),
    },
    {
      label: t("categories"),
      cells: entries.map(({ categories }) => categories.slice(0, 3).map((category) => categoryLabel(category.name)).join(", ") || "—"),
    },
    {
      label: t("since"),
      cells: entries.map(({ server }) => format.dateTime(new Date(server.createdAt), { month: "short", year: "numeric" })),
    },
  ];

  const highest = ({ scores }: Row) => Math.max(0, ...(scores ?? []).filter((value) => value != null));
  const isBest = (row: Row, column: number) => entries.length > 1 && row.scores?.[column] === highest(row);
  // Two servers fit a phone once each label sits above its figures; more of them scroll.
  const isPair = entries.length === 2;

  return (
    <div className={cn(groupClass, "relative overflow-x-auto")}>
      <table
        className={cn("w-full table-fixed text-sm", isPair && "max-sm:block max-sm:[&_tbody]:block max-sm:[&_thead]:block max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-2")}
        style={isPair ? undefined : { minWidth: `${7 + entries.length * 9}rem` }}
      >
        <thead>
          <tr>
            <td className={cn("sticky left-0 w-28 bg-page sm:w-44 sm:bg-tile", isPair && "max-sm:hidden")} />
            {entries.map(({ server }, column) => (
              <th key={server.id} scope="col" className="px-3 py-3 text-left align-bottom font-extrabold break-words" style={{ boxShadow: `inset 0 4px ${colors[column]}` }}>
                <ServerImage imageUrl={server.imageUrl} name={server.name} className="mb-1.5 size-8 rounded-sm" />
                <Link href={serverPath(server.id, server.name)} className={linkClass}>
                  {server.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-line">
              <th scope="row" className={cn("sticky left-0 bg-page px-3 sm:bg-tile py-2.5 text-left font-medium text-ink-muted", isPair && "max-sm:col-span-2 max-sm:pb-0")}>
                {row.label}
              </th>
              {row.cells.map((cell, column) => (
                <td key={entries[column].server.id} className={cn("px-3 py-2.5 align-top break-words tabular-nums", row.scores && "text-base font-bold")}>
                  <span className="inline-flex items-center gap-1.5">
                    {cell}
                    {isBest(row, column) && <Image src="/images/icons/records.webp" alt={t("best")} width={16} height={16} />}
                  </span>
                  {row.notes?.[column] && <span className="block text-xs font-medium text-ink-muted">{row.notes[column]}</span>}
                  {row.hasBars && (
                    <span aria-hidden="true" className="mt-1 block h-1.5 bg-panel">
                      <span
                        className="block h-full"
                        style={{ width: `${(100 * (row.scores?.[column] ?? 0)) / (highest(row) || 1)}%`, background: colors[column] }}
                      />
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-line">
            <td className={cn("sticky left-0 bg-page sm:bg-tile", isPair && "max-sm:hidden")} />
            {entries.map(({ server }) => (
              <td key={server.id} className="px-2 py-3 align-top">
                <VoteButton
                  serverId={server.id}
                  serverName={server.name}
                  initialVoteCount={server.voteCount}
                  onVoted={() => void mutate()}
                  className="sm:w-full"
                  compact
                />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
