import type { useFormatter, useTranslations } from "next-intl";
import type { RankingSort } from "@/http/rankings";
import type { ServerRow } from "./server-row";

type Formatter = ReturnType<typeof useFormatter>;
type Translate = ReturnType<typeof useTranslations>;

const formatDate = (format: Formatter, date: string) =>
  format.dateTime(new Date(date), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const playersLabel = (row: ServerRow, t: Translate) =>
  row.players === null ? t("row.offline") : t("row.players", { count: row.players });

export interface RankingMetric {
  /** `null` when the value is a live reading and the server is offline. */
  value: string | null;
  /** Secondary line of a list row. The player ranking shows the monthly growth instead. */
  detail: string | null;
  /** Caption under a podium value. */
  caption: string | null;
  positive?: boolean;
}

/** The value each ranking puts forward, shared by the list and the podium. */
export function buildMetric(sort: RankingSort, row: ServerRow, format: Formatter, t: Translate): RankingMetric {
  const isOffline = row.players === null;

  switch (sort) {
    case "trending": {
      const growth = row.weeklyGrowth ?? 0;
      return {
        value: isOffline
          ? null
          : format.number(growth, { style: "percent", signDisplay: "always", maximumFractionDigits: 0 }),
        detail: isOffline ? null : playersLabel(row, t),
        caption: t("row.thisWeek"),
        positive: growth >= 0,
      };
    }
    case "votes":
      return {
        value: format.number(row.monthlyVotes),
        detail: playersLabel(row, t),
        caption: t("row.votesThisMonth", { count: row.monthlyVotes }),
      };
    case "peak": {
      const date = row.peakAt ? formatDate(format, row.peakAt) : null;
      return { value: format.number(row.peak ?? 0), detail: date, caption: date };
    }
    case "newest":
      return { value: formatDate(format, row.createdAt), detail: playersLabel(row, t), caption: t("row.added") };
    case "players":
      return { value: isOffline ? null : format.number(row.players ?? 0), detail: null, caption: null };
  }
}
