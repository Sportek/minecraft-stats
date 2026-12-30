"use client";
import { fetcher, getBaseUrl, HttpError } from "@/app/_cheatcode";
import { getServerStats } from "@/http/server";
import { ServerStat } from "@/types/server";
import { isModerator as hasModeratorRole } from "@/lib/roles";

import { ServerData } from "@/app/[locale]/(pages)/(index)/page";
import { DailyRhythm } from "@/components/stats/daily-rhythm";
import { SERIES_COLORS, StatsChart, toChartPoints } from "@/components/chart/stats-chart";
import {
  clampPeriod,
  DEFAULT_PERIOD,
  earliestSelectable,
  Period,
  periodBounds,
  periodRangeMs,
  toAllowance,
  toStatsQuery,
} from "@/components/stats/period";
import { StatsExportButton } from "@/components/stats/stats-export-button";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useNow } from "@/hooks/use-now";
import { useAuth } from "@/contexts/auth";
import { SeriesMode, SeriesModeToggle } from "@/components/stats/series-mode-toggle";
import { ServerFAQStructuredData, ServerStructuredData } from "@/components/seo/structured-data";
import ServerAdminActions from "@/components/serveur/server-admin-actions";
import ServerDetailHeader from "@/components/serveur/server-detail-header";
import ClaimServerBanner from "@/components/serveur/claim-server-banner";
import ServerFAQ from "@/components/serveur/server-faq";
import ImprovedCard from "@/components/serveur/improved-card";
import AdSlot from "@/components/ads/ad-slot";
import { Spinner } from "@/components/ui/spinner";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";

/**
 * Page d'indisponibilité : serveur inexistant (404) ou masqué par son
 * propriétaire (410). Les deux cas partagent la mise en page ; seuls l'icône
 * et le texte changent, pour qu'un vieux lien vers un serveur masqué explique
 * pourquoi il n'est plus là au lieu de laisser croire à une erreur.
 */
const ServerUnavailable = ({ reason }: { reason: "notFound" | "hidden" }) => {
  const t = useTranslations("Servers");
  const icon = reason === "hidden" ? "mdi:eye-off-outline" : "mdi:server-off";
  return (
    <main className="flex-1 space-y-4 py-4">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="bg-card text-card-foreground border border-border rounded-lg shadow-xs p-8 space-y-6 max-w-md w-full">
            <div className="space-y-2 text-center">
              <div className="w-16 h-16 mx-auto bg-secondary text-muted-foreground rounded-full flex items-center justify-center">
                <Icon icon={icon} className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-semibold text-foreground">{t(`detail.${reason}.title`)}</h2>
              <p className="text-sm text-muted-foreground">{t(`detail.${reason}.description`)}</p>
            </div>
            <Link
              href="/"
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-accent-foreground bg-accent hover:bg-accent/90 rounded-md transition-colors"
            >
              <Icon icon="mdi:home" className="w-4 h-4" />
              {t("detail.notFound.backHome")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};

/**
 * Erreur de chargement autre qu'un vrai 404 : rate-limit (429), erreur
 * serveur (5xx), panne réseau… On l'annonce comme telle — surtout pas
 * comme « serveur introuvable » — et on propose de réessayer.
 */
const ServerLoadError = ({ error, onRetry }: { error: Error; onRetry: () => void }) => {
  const t = useTranslations("Servers");
  const isRateLimited = error instanceof HttpError && error.status === 429;
  return (
    <main className="flex-1 space-y-4 py-4">
      <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
        <div className="bg-card text-card-foreground border border-border rounded-lg shadow-xs p-8 space-y-6 max-w-md w-full">
          <div className="space-y-2 text-center">
            <div className="w-16 h-16 mx-auto bg-secondary text-muted-foreground rounded-full flex items-center justify-center">
              <Icon icon={isRateLimited ? "mdi:timer-sand" : "mdi:alert-circle-outline"} className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">
              {isRateLimited ? t("detail.error.rateLimitTitle") : t("detail.error.genericTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isRateLimited ? t("detail.error.rateLimitDescription") : t("detail.error.genericDescription")}
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-accent-foreground bg-accent hover:bg-accent/90 rounded-md transition-colors"
          >
            <Icon icon="mdi:refresh" className="w-4 h-4" />
            {t("detail.error.retry")}
          </button>
        </div>
      </div>
    </main>
  );
};

const bearer = (token: string | null) => (token ? { Authorization: `Bearer ${token}` } : undefined);

/** `shift` moves the range into the past, to read the one that came before it. */
const fetchStats = (serverId: number, period: Period, token: string | null, shift = 0) => {
  const { fromDate, toDate, interval } = toStatsQuery(period, Date.now());
  const from = fromDate === undefined ? undefined : fromDate - shift;
  return getServerStats(serverId, from, toDate - shift, interval, token);
};

const ServerPage = () => {
  const { serverId } = useParams();
  const locale = useLocale();
  const t = useTranslations("Servers");
  const { getToken, user } = useAuth();

  const isModerator = hasModeratorRole(user);
  const {
    data: serverData,
    error: serverError,
    isLoading: isServerLoading,
    mutate: retryServer,
  } = useSWR<ServerData, Error>(
    [`${getBaseUrl()}/servers/${serverId}`, isModerator],
    ([url]) => fetcher(url, { headers: isModerator ? bearer(getToken()) : undefined }),
    {
      // Aligné sur le TTL Redis backend (300s) — cf. P.2.1
      refreshInterval: 1000 * 60 * 5,
    }
  );

  const [selectedPeriod, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [seriesMode, setSeriesMode] = useState<SeriesMode>("average");
  const entitlements = useEntitlements();
  const allowance = toAllowance(entitlements);

  // Dérivée plutôt que stockée : une déconnexion resserre le palier, et la période
  // choisie doit y revenir d'elle-même — sinon le graphe part en erreur 400.
  const now = useNow();
  const period = clampPeriod(selectedPeriod, allowance, now);

  const {
    data: statsData,
    error: statsError,
    isLoading: isStatsLoading,
    mutate: retryStats,
  } = useSWR<ServerStat[], Error>(
    ["server-stats", serverId, period, entitlements.tier],
    () => fetchStats(Number(serverId), period, getToken()),
    { refreshInterval: 1000 * 60 * 2, keepPreviousData: true }
  );

  // The range before this one feeds the hover card only: asked for on first hover,
  // and not at all when it starts before what the tier can read.
  const [wantsPrevious, setWantsPrevious] = useState(false);
  const span = periodRangeMs(period);
  const earliest = now === null ? null : earliestSelectable(allowance, now);
  const bounds = now === null ? null : periodBounds(period, now, 0);
  const hasPrevious = span !== null && bounds !== null && (earliest === null || bounds.from - span >= earliest);
  const { data: previousData } = useSWR<ServerStat[], Error>(
    wantsPrevious && hasPrevious ? ["server-stats-previous", serverId, period, entitlements.tier] : null,
    () => fetchStats(Number(serverId), period, getToken(), span ?? 0),
    { shouldRetryOnError: false }
  );

  // After a failure SWR still holds the previous range: never draw it under the new one.
  const stats = statsError ? [] : (statsData ?? []);
  const previous =
    span === null || !previousData
      ? undefined
      : toChartPoints(previousData, seriesMode).map((point) => ({ ...point, time: point.time + span }));
  const createdAt = serverData?.server.createdAt;

  if (isServerLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Spinner size="md" />
          <p className="text-sm">{t("detail.loading")}</p>
        </div>
      </div>
    );
  }

  if (serverError) {
    if (serverError instanceof HttpError && serverError.status === 404) {
      return <ServerUnavailable reason="notFound" />;
    }
    if (serverError instanceof HttpError && serverError.status === 410) {
      return <ServerUnavailable reason="hidden" />;
    }
    return <ServerLoadError error={serverError} onRetry={() => retryServer()} />;
  }

  // Filet de sécurité : réponse 200 sans payload exploitable.
  if (!serverData?.server) {
    return <ServerUnavailable reason="notFound" />;
  }

  return (
    <main className="flex-1 space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* `min-w-0` : sans lui, le fil d'Ariane impose sa largeur de contenu au
            conteneur flex et le nom d'un serveur un peu long déborde à droite au
            lieu d'être tronqué. */}
        <nav
          aria-label={t("detail.breadcrumbAria")}
          className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"
        >
          <Link href="/" className="text-accent transition-colors hover:underline">
            {t("detail.breadcrumb")}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate font-medium text-foreground">{serverData.server.name}</span>
        </nav>

        {/* Ne s'affiche que pour les admins Minecraft Stats. */}
        <ServerAdminActions serverId={serverData.server.id} serverName={serverData.server.name} />
      </div>

      <ServerStructuredData
        server={serverData.server}
        categories={serverData.categories}
        playerCount={serverData.server.lastPlayerCount ?? 0}
        maxPlayers={serverData.server.lastMaxCount ?? undefined}
        locale={locale}
      />
      <ServerFAQStructuredData
        server={serverData.server}
        currentPlayers={serverData.server.lastPlayerCount ?? 0}
        maxPlayers={serverData.server.lastMaxCount ?? 0}
        locale={locale}
      />

      <ServerDetailHeader
        server={serverData.server}
        stats={serverData.stats}
        categories={serverData.categories}
        growthStat={serverData.growthStat}
      />

      <ClaimServerBanner
        serverId={serverData.server.id}
        serverName={serverData.server.name}
        verified={serverData.server.ownerVerifiedAt !== null}
      />

      <AdSlot
        placement="server"
        serverId={Number(serverId)}
        serverCategoryIds={serverData.categories.map((category) => category.id)}
      />

      <section className="rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex flex-col gap-2 border-b border-border px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Icon icon="material-symbols:show-chart" className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">{t("detail.history.title")}</h2>
              <p className="text-xs text-muted-foreground">{t("detail.history.subtitle")}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <SeriesModeToggle value={seriesMode} onChange={setSeriesMode} />
            <StatsExportButton
              serverId={Number(serverId)}
              period={period}
              entitlements={entitlements}
            />
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <StatsChart
            series={[{ id: Number(serverId), label: serverData.server.name, color: SERIES_COLORS[0], points: toChartPoints(stats, seriesMode) }]}
            period={period}
            onPeriodChange={setPeriod}
            allowance={allowance}
            since={createdAt ? new Date(createdAt).getTime() : undefined}
            previous={previous}
            onInspect={() => setWantsPrevious(true)}
            isLoading={isStatsLoading}
            onRetry={statsError ? () => retryStats() : undefined}
          />
        </div>

        {/* Même donnée, repliée sur une journée : la chronologie dit comment le serveur
            évolue, la bande dit à quelle heure il se remplit. Sa fenêtre est réglée
            indépendamment de la période du graphe ci-dessus. */}
        <DailyRhythm serverId={Number(serverId)} seriesMode={seriesMode} />
      </section>

      <ImprovedCard
        isLoading={isStatsLoading}
        server={serverData.server}
        stats={stats}
      />

      <ServerFAQ
        server={serverData.server}
        currentPlayers={serverData.server.lastPlayerCount ?? 0}
        maxPlayers={serverData.server.lastMaxCount ?? 0}
      />
    </main>
  );
};

export default ServerPage;
