"use client";

import { CopyAddress } from "@/components/rankings/copy-address";
import { ServerName } from "@/components/rankings/server-name";
import type { ServerRow } from "@/components/rankings/server-row";
import { ServerTags } from "@/components/rankings/server-tags";
import { Sparkline } from "@/components/rankings/sparkline";
import { Growth, Offline } from "@/components/rankings/values";
import ServerImage from "@/components/serveur/card/server-image";
import ServerLanguages from "@/components/serveur/card/server-languages";
import { FavoriteHeart } from "@/components/serveur/favorite-heart";
import { useFormatter, useTranslations } from "next-intl";

export function FavoriteCard({ row }: Readonly<{ row: ServerRow }>) {
  const t = useTranslations("Rankings.row");
  const format = useFormatter();

  return (
    <li className="relative isolate flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-tile p-4 hover:bg-panel">
      <div className="flex items-center gap-3">
        <ServerImage imageUrl={row.imageUrl} name={row.name} className="size-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <ServerName row={row} className="text-[17px]" />
            <ServerLanguages languages={row.languages} max={1} className="relative z-10 shrink-0" />
          </div>
          <CopyAddress serverId={row.id} address={row.address} />
        </div>
        <FavoriteHeart serverId={row.id} className="relative z-10 self-start" />
      </div>
      <div className="flex items-baseline justify-between gap-2">
        {row.players === null ? (
          <Offline />
        ) : (
          <b className="text-3xl font-extrabold tracking-tight tabular-nums">{format.number(row.players)}</b>
        )}
        <Growth value={row.monthlyGrowth} />
      </div>
      <Sparkline series={row.series} label={t("chart")} />
      <div className="flex items-center justify-between gap-2">
        <ServerTags row={row} />
        <span className="shrink-0 text-[13px] text-ink-muted">
          <b className="text-ink">{format.number(row.votes, { notation: "compact" })}</b> {t("votes", { count: row.votes })}
        </span>
      </div>
    </li>
  );
}
