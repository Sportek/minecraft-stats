import { getTranslations } from "next-intl/server";
import { GraphCard } from "@/components/discord/graph-card";
import { RankingCard } from "@/components/discord/ranking-card";
import { ServerCard } from "@/components/discord/server-card";
import { VoteCard } from "@/components/discord/vote-card";
import { apiFetch } from "@/http/client";
import type { RankingEntry, RankingResponse } from "@/http/rankings";
import { formatGrowth } from "@/lib/format";
import type { Category, Server, ServerGrowthStat, ServerStat } from "@/types/server";
import { loadIcon, loadLogo } from "./assets";

const DAY_MS = 86_400_000;
const STALE_AFTER_MS = 30 * 60_000;

export const TOP_SORTS = ["players", "trending", "peak", "newest", "votes"] as const;
export type TopSort = (typeof TOP_SORTS)[number];

const get = <T,>(path: string) => apiFetch<T>(path, { cache: "no-store" });

const getDetails = (id: number) =>
  get<{ server: Server; categories: Category[]; growthStat: ServerGrowthStat | null }>(`/servers/${id}`);

const getMonthlyVotes = async (id: number) =>
  (await get<{ monthlyVoteCount: number }>(`/servers/${id}/vote-status`)).monthlyVoteCount;

const isOnline = (server: Server) =>
  !!server.lastStatsAt && Date.now() - new Date(server.lastStatsAt).getTime() < STALE_AFTER_MS;

export async function serverCard(id: number, locale: string) {
  const now = Date.now();
  const [t, { server, categories, growthStat }, history, monthlyVotes, logo] = await Promise.all([
    getTranslations({ locale, namespace: "Discord" }),
    getDetails(id),
    get<ServerStat[]>(`/servers/${id}/stats?fromDate=${now - DAY_MS}&toDate=${now}&interval=30%20minutes`),
    getMonthlyVotes(id),
    loadLogo(),
  ]);
  const format = (value: number) => value.toLocaleString(locale);
  const online = isOnline(server);
  const weekly = growthStat?.weeklyGrowth;

  return (
    <ServerCard
      logo={logo}
      icon={await loadIcon(server.imageUrl)}
      server={server}
      categories={categories}
      online={online}
      history={history.flatMap((stat) => (stat.playerCount == null ? [] : [stat.playerCount]))}
      labels={{ status: t(online ? "online" : "offline"), players: t("players"), lastDay: t("lastDay") }}
      playerCount={online && server.lastPlayerCount != null ? format(server.lastPlayerCount) : null}
      stats={[
        { label: t("record"), value: server.peakPlayerCount == null ? "—" : format(server.peakPlayerCount) },
        { label: t("weekly"), value: weekly == null ? "—" : formatGrowth(weekly), positive: (weekly ?? 0) > 0 },
        { label: t("monthlyVotes"), value: format(monthlyVotes) },
      ]}
    />
  );
}

function rankedValue(sort: TopSort, { server, growthStat, monthlyVoteCount }: RankingEntry) {
  if (sort === "trending") return growthStat?.weeklyGrowth ?? 0;
  if (sort === "votes") return monthlyVoteCount;
  if (sort === "peak") return server.peakPlayerCount ?? 0;
  return isOnline(server) ? (server.lastPlayerCount ?? 0) : 0;
}

export async function topCard(sort: TopSort, type: string | null, locale: string) {
  const query = new URLSearchParams({ sort, limit: "10", ...(type && { type }) });
  const [t, { data }, logo] = await Promise.all([
    getTranslations({ locale, namespace: "Discord" }),
    get<RankingResponse>(`/servers/paginate?${query}`),
    loadLogo(),
  ]);
  const highest = Math.max(1, ...data.map((entry) => rankedValue(sort, entry)));
  const rows = await Promise.all(
    data.map(async (entry) => {
      const value = rankedValue(sort, entry);
      return {
        id: entry.server.id,
        name: entry.server.name,
        icon: await loadIcon(entry.server.imageUrl),
        value: sort === "trending" ? formatGrowth(value) : value.toLocaleString(locale),
        share: Math.max(0, value) / highest,
      };
    })
  );

  return <RankingCard logo={logo} title={t(`top.${sort}`)} rows={rows} />;
}

export async function voteCard(id: number, locale: string) {
  const [t, { server }, monthlyVotes, logo] = await Promise.all([
    getTranslations({ locale, namespace: "Discord" }),
    getDetails(id),
    getMonthlyVotes(id),
    loadLogo(),
  ]);

  return (
    <VoteCard
      logo={logo}
      icon={await loadIcon(server.imageUrl)}
      name={server.name}
      prompt={t("votePrompt")}
      count={monthlyVotes.toLocaleString(locale)}
      countLabel={t("monthlyVotes")}
    />
  );
}

export const GRAPH_PERIODS = {
  "24h": { duration: DAY_MS, interval: "30 minutes" },
  "7d": { duration: 7 * DAY_MS, interval: "1 hour" },
  "30d": { duration: 30 * DAY_MS, interval: "6 hours" },
} as const;
export type GraphPeriod = keyof typeof GRAPH_PERIODS;

export async function graphCard(id: number, period: GraphPeriod, locale: string) {
  const { duration, interval } = GRAPH_PERIODS[period];
  const now = Date.now();
  const query = new URLSearchParams({ fromDate: String(now - duration), toDate: String(now), interval });
  const [t, { server }, history, logo] = await Promise.all([
    getTranslations({ locale, namespace: "Discord" }),
    getDetails(id),
    get<ServerStat[]>(`/servers/${id}/stats?${query}`),
    loadLogo(),
  ]);
  const values = history.flatMap((stat) => (stat.playerCount == null ? [] : [stat.playerCount]));
  const format = (value: number) => Math.round(value).toLocaleString(locale);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const stats = values.length
    ? [
        { label: t("graph.minimum"), value: format(Math.min(...values)) },
        { label: t("graph.average"), value: format(average) },
        { label: t("graph.maximum"), value: format(Math.max(...values)) },
      ]
    : [];

  return (
    <GraphCard
      logo={logo}
      icon={await loadIcon(server.imageUrl)}
      name={server.name}
      period={t(`graph.periods.${period}`)}
      values={values}
      empty={t("graph.empty")}
      stats={stats}
    />
  );
}
