import AdSlot from "@/components/ads/ad-slot";
import { AddServerBand } from "@/components/home/add-server-band";
import { Categories } from "@/components/home/categories";
import { DiscordBand } from "@/components/home/discord-band";
import { FavoritesSection } from "@/components/home/favorites-section";
import { Figures } from "@/components/home/figures";
import { GlobalChartSection } from "@/components/home/global-chart-section";
import { Hero } from "@/components/home/hero";
import { LatestArticlesSection } from "@/components/home/latest-articles-section";
import { LinkPagesBand } from "@/components/home/link-pages-band";
import { Movers } from "@/components/home/movers";
import { RankingSection } from "@/components/home/ranking-section";
import { VotesBand } from "@/components/home/votes-band";
import { toRankingPage } from "@/components/rankings/server-row";
import { OrganizationStructuredData, WebsiteStructuredData } from "@/components/seo/structured-data";
import { areLinkPagesOpen } from "@/http/link-page";
import { getFilterOptions, getRanking, PODIUM_SIZE, type RankingSort } from "@/http/rankings";
import { getWebsiteStats } from "@/http/server";
import { buildAlternates, localeOrigin } from "@/lib/domain-server";
import type { Category, Server, ServerGrowthStat, ServerStat } from "@/types/server";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

export interface ServerData {
  server: Server;
  stats: ServerStat[];
  categories: Category[];
  growthStat: ServerGrowthStat | null;
}

export const revalidate = 600;

// The locale layout no longer knows the request path, so every indexable page
// declares its own canonical/hreflang.
export const generateMetadata = async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
  const { locale } = await params;
  return {
    alternates: {
      ...buildAlternates(locale),
      types: { "application/rss+xml": `${localeOrigin(locale)}/feed.xml` },
    },
  };
};

// A section whose request failed is left out rather than breaking the page.
const topServers = (sort: RankingSort, limit: number) =>
  getRanking(sort, limit)
    .then(toRankingPage)
    .catch(() => null);

const Home = async ({ params }: { params: Promise<{ locale: string }> }) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const [players, votes, trending, newest, peak, stats, [categories], linkPagesOpen] = await Promise.all([
    topServers("players", 8),
    topServers("votes", PODIUM_SIZE),
    topServers("trending", 4),
    topServers("newest", 4),
    topServers("peak", 4),
    getWebsiteStats().catch(() => null),
    getFilterOptions(),
    areLinkPagesOpen(),
  ]);
  const movers = [
    { sort: "trending" as const, rows: trending?.rows ?? [] },
    { sort: "newest" as const, rows: newest?.rows ?? [] },
    { sort: "peak" as const, rows: peak?.rows ?? [] },
  ];

  return (
    <>
      <WebsiteStructuredData locale={locale} />
      <OrganizationStructuredData />
      <main className="flex w-full flex-1 flex-col gap-8 py-4 sm:gap-10 sm:py-6">
        <Hero locale={locale} servers={players?.rows ?? []} totalServers={stats?.totalServers} />
        {stats && <Figures stats={stats} />}
        <AdSlot placement="home" />
        <RankingSection initial={players} />
        {votes && votes.rows.length === PODIUM_SIZE && <VotesBand rows={votes.rows} />}
        <FavoritesSection />
        {movers.every((list) => list.rows.length > 0) && <Movers lists={movers} />}
        <AddServerBand locale={locale} />
        <GlobalChartSection />
        {categories.length > 0 && <Categories categories={categories} counts={stats?.categoryCounts ?? {}} />}
        {linkPagesOpen && <LinkPagesBand creator={stats?.topCreator ?? null} />}
        <LatestArticlesSection />
        <DiscordBand />
      </main>
    </>
  );
};

export default Home;
