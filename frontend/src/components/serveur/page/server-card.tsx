"use client";

import { categoryIcon, useCategoryLabel } from "@/components/rankings/categories";
import { CopyAddress } from "@/components/rankings/copy-address";
import { EDITION_LABELS } from "@/components/rankings/filters";
import { versionRange } from "@/components/rankings/server-row";
import { useFavoriteToggle } from "@/components/serveur/card/use-favorite-toggle";
import ServerImage from "@/components/serveur/card/server-image";
import ServerLanguages from "@/components/serveur/card/server-languages";
import VoteButton from "@/components/serveur/vote-button";
import { PixelTick } from "@/components/ui/pixel-tick";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import type { Category, Server, ServerGrowthStat, ServerRanks } from "@/types/server";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { cleanWebsiteHost, toWebsiteHref } from "@/utils/server-website";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { panelClass } from "./panel";

interface ServerCardProps {
  server: Server;
  categories: Category[];
  growthStat: ServerGrowthStat | null;
  ranks: ServerRanks | undefined;
}

const tagClass = "rounded border border-line bg-tile px-2 py-1.5 text-[13px] leading-none font-semibold text-ink-muted";
const badgeClass = "rounded border px-2 py-1 text-xs font-semibold";

export function ServerCard({ server, categories, growthStat, ranks }: Readonly<ServerCardProps>) {
  const t = useTranslations("Servers");
  const categoryLabel = useCategoryLabel();
  const host = cleanWebsiteHost(server.website);
  const version = versionRange(server.version);

  return (
    <section
      className={cn(
        panelClass,
        "flex flex-col gap-4 bg-linear-to-r from-sky-200/70 to-tile p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:from-sky-950/60"
      )}
    >
      <div className="min-w-0 space-y-3">
        <div className="flex items-center gap-3">
          <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-10 rounded-md" />
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="min-w-0 text-2xl break-words font-extrabold tracking-tight sm:text-3xl">{server.name}</h1>
              <ServerLanguages languages={server.languages ?? []} className="shrink-0" />
              {server.ownerVerifiedAt !== null && <VerifiedTick />}
              <FavoriteHeart serverId={server.id} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3">
              <CopyAddress address={server.address.toLowerCase()} />
              {host && (
                <a href={toWebsiteHref(host)} target="_blank" rel="noopener noreferrer" className="truncate text-[13px] text-ink-muted underline underline-offset-2 hover:text-ink">
                  {host}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <span className={tagClass}>
            <b className="font-bold text-ink">{EDITION_LABELS[server.type]}</b>
            {version && ` ${version}`}
          </span>
          {categories.map((category) => (
            <span key={category.id} className={cn(tagClass, "flex items-center gap-1")}>
              <Image src={`/images/icons/${categoryIcon(category.name)}.webp`} alt="" width={14} height={14} className="[image-rendering:pixelated]" />
              {categoryLabel(category.name)}
            </span>
          ))}
          {server.moderationStatus === "pending" && <span className={cn(badgeClass, "border-line bg-panel")}>{t("moderation.pendingBadge")}</span>}
          {server.moderationStatus === "blocked" && <span className={cn(badgeClass, "border-red-700/40 text-red-700 dark:text-red-400")}>{t("moderation.blockedBadge")}</span>}
          {server.boostStatus === "boosting" && <span className={cn(badgeClass, "border-red-700/40 text-red-700 dark:text-red-400")}>{t("boost.badge")}</span>}
        </div>

        {ranks && <VoteRank votes={ranks.votes} />}
      </div>

      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        <PlayerCount server={server} monthlyGrowth={growthStat?.monthlyGrowth ?? null} />
        <VoteButton serverId={server.id} serverName={server.name} initialVoteCount={server.voteCount} />
      </div>
    </section>
  );
}

function PlayerCount({ server, monthlyGrowth }: Readonly<{ server: Server; monthlyGrowth: number | null }>) {
  const t = useTranslations("Servers.detail");
  const format = useFormatter();
  const now = useNow();
  // Until the clock is known the stored count is shown, as in the server rendered page.
  const online = server.lastPlayerCount != null && (now === null || isRecentlyPinged(server.lastStatsAt, now));

  if (!online) return <p className="text-3xl font-extrabold text-ink-muted">{t("offline")}</p>;

  return (
    <div className="flex flex-wrap items-baseline gap-x-3 sm:flex-col sm:items-end sm:gap-0">
      <p className="text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{format.number(server.lastPlayerCount!)}</p>
      <p className="flex items-center gap-1.5 text-sm text-ink-muted">
        <span aria-hidden="true" className="size-2.5 bg-green-600" />
        {t("players")}
        {monthlyGrowth !== null && (
          <span
            title={t("monthlyGrowth")}
            className={cn("font-bold tabular-nums", monthlyGrowth < 0 ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}
          >
            {monthlyGrowth < 0 ? "▼" : "▲"} {format.number(Math.abs(monthlyGrowth), { maximumFractionDigits: 1 })} %
          </span>
        )}
      </p>
    </div>
  );
}

function VoteRank({ votes }: Readonly<{ votes: ServerRanks["votes"] }>) {
  const t = useTranslations("Servers.voteRank");
  if (votes.rank === null) return null;
  const bold = (chunks: React.ReactNode) => <b className="text-ink">{chunks}</b>;

  return (
    <p className="text-sm text-ink-muted">
      {t.rich("rank", { rank: votes.rank, b: bold })}
      {votes.next && <> {t.rich("next", { count: votes.next.votesToPass, name: votes.next.name, b: bold })}</>}
    </p>
  );
}

function VerifiedTick() {
  const t = useTranslations("Servers.claim");

  return (
    <Popover>
      <PopoverTrigger aria-label={t("verifiedBadge")} className="shrink-0 cursor-pointer text-green-700 dark:text-green-400">
        <PixelTick />
      </PopoverTrigger>
      <PopoverContent side="top" className="w-auto px-3 py-2 text-sm">
        {t("verifiedBadge")}
      </PopoverContent>
    </Popover>
  );
}

function FavoriteHeart({ serverId }: Readonly<{ serverId: number }>) {
  const t = useTranslations("Servers.card.favorite");
  const { active, toggle } = useFavoriteToggle(serverId);
  const label = active ? t("remove") : t("add");

  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} aria-pressed={active} className="shrink-0 cursor-pointer p-1 transition-transform hover:scale-110">
      <Image src={`/images/icons/heart${active ? "" : "-empty"}.webp`} alt="" width={20} height={20} className="[image-rendering:pixelated]" />
    </button>
  );
}
