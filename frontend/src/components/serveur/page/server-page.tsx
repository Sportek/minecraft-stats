"use client";
import { fetcher, getBaseUrl, HttpError } from "@/app/_cheatcode";
import type { ServerData, ServerRanks } from "@/types/server";
import AdSlot from "@/components/ads/ad-slot";
import { ServerStructuredData } from "@/components/seo/structured-data";
import ClaimServerBanner from "@/components/serveur/claim-server-banner";
import { useCreators } from "@/components/serveur/page/creators-slot";
import { HistoryCard } from "@/components/serveur/page/history-card";
import { KeyFigures } from "@/components/serveur/page/key-figures";
import { ServerLoadError, ServerUnavailable } from "@/components/serveur/page/page-states";
import { ServerCard } from "@/components/serveur/page/server-card";
import { ServerRankings } from "@/components/serveur/page/server-ranks";
import { usePlayerHistory } from "@/components/serveur/page/use-player-history";
import { useWeekStats } from "@/components/serveur/page/use-week-stats";
import { WhenToPlay } from "@/components/serveur/page/when-to-play";
import ReportServerButton from "@/components/serveur/report-server-button";
import ServerAdminActions from "@/components/serveur/server-admin-actions";
import ServerFAQ from "@/components/serveur/server-faq";
import { StatsExportButton } from "@/components/stats/stats-export-button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/contexts/auth";
import { useNow } from "@/hooks/use-now";
import { getServerRanks } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { isModerator as hasModeratorRole } from "@/lib/roles";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import useSWR from "swr";

const bearer = (token: string | null) => (token ? { Authorization: `Bearer ${token}` } : undefined);

interface ServerPageProps {
  /** Missing for a hidden or pending server, which only a moderator's token can read. */
  initialServer: ServerData | undefined;
  initialRanks: ServerRanks | undefined;
}

export function ServerPage({ initialServer, initialRanks }: Readonly<ServerPageProps>) {
  const serverId = Number(useParams().serverId);
  const locale = useLocale();
  const t = useTranslations("Servers");
  const { getToken, user } = useAuth();
  const creators = useCreators();

  const isModerator = hasModeratorRole(user);
  const {
    data: serverData,
    error: serverError,
    mutate: retryServer,
  } = useSWR<ServerData, Error>(
    [`${getBaseUrl()}/servers/${serverId}`, isModerator],
    ([url]) => fetcher(url, { headers: isModerator ? bearer(getToken()) : undefined }),
    // Matches the 300 s Redis TTL of the backend.
    { refreshInterval: 1000 * 60 * 5, fallbackData: initialServer }
  );
  const { data: ranks, mutate: refreshRanks } = useSWR(["server-ranks", serverId], () => getServerRanks(serverId), {
    refreshInterval: 1000 * 60 * 5,
    fallbackData: initialRanks,
  });
  const week = useWeekStats(serverId);
  const now = useNow();
  const history = usePlayerHistory(serverId);

  if (!serverData && !serverError) {
    return (
      <main className="flex min-h-[400px] flex-1 flex-col items-center justify-center gap-6 py-6">
        <div className="flex items-center gap-3 text-ink-muted">
          <Spinner size="md" />
          <p className="text-sm">{t("detail.loading")}</p>
        </div>
        {creators}
      </main>
    );
  }

  if (serverError) {
    if (serverError instanceof HttpError && serverError.status === 404) {
      return <ServerUnavailable reason="notFound" />;
    }
    if (serverError instanceof HttpError && serverError.status === 410) {
      return <ServerUnavailable reason="hidden" />;
    }
    // A failed refresh keeps showing what is already on screen.
    if (!serverData) return <ServerLoadError error={serverError} onRetry={() => retryServer()} />;
  }

  // A 200 without a usable payload.
  if (!serverData?.server) {
    return <ServerUnavailable reason="notFound" />;
  }

  const { server, categories, growthStat } = serverData;
  // The cached page can be hours old: its count stays on screen until the browser has read a newer one.
  const isCachedPage = serverData === initialServer;
  const players = isCachedPage || now === null || isRecentlyPinged(server.lastStatsAt, now) ? server.lastPlayerCount : null;

  return (
    <main className="flex-1 space-y-4 py-4 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Without `min-w-0` a long server name pushes the breadcrumb off screen. */}
        <nav aria-label={t("detail.breadcrumbAria")} className="flex min-w-0 items-center gap-2 text-sm text-ink-muted">
          <Link href="/" className="underline underline-offset-2 hover:text-ink">
            {t("detail.breadcrumb")}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-ink">{server.name}</span>
        </nav>
        <ServerAdminActions serverId={server.id} serverName={server.name} />
      </div>

      <ServerStructuredData
        server={server}
        categories={categories}
        playerCount={server.lastPlayerCount ?? 0}
        maxPlayers={server.lastMaxCount ?? undefined}
        locale={locale}
      />

      <ServerCard server={server} categories={categories} growthStat={growthStat} ranks={ranks} players={players} onVoted={() => void refreshRanks()} />
      <ClaimServerBanner serverId={server.id} serverName={server.name} verified={server.ownerVerifiedAt !== null} />
      <HistoryCard server={server} history={history} />
      <KeyFigures server={server} growthStat={growthStat} />
      <AdSlot placement="server" serverId={serverId} serverCategoryIds={categories.map((category) => category.id)} />
      <WhenToPlay stats={week.stats} onRetry={week.retry} />

      <div className="grid gap-4 empty:hidden md:grid-cols-2 [&>*:only-child]:md:col-span-2">
        {ranks && <ServerRankings server={server} players={players} ranks={ranks} />}
        {creators}
      </div>

      <ServerFAQ server={server} weekStats={week.stats} players={players} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <StatsExportButton serverId={serverId} period={history.period} entitlements={history.entitlements} />
        <ReportServerButton serverId={server.id} serverName={server.name} />
      </div>
    </main>
  );
}
