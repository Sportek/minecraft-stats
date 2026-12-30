"use client";

import { Sparkline } from "@/components/rankings/sparkline";
import type { ServerRow as ServerFigures } from "@/components/rankings/server-row";
import ServerImage from "@/components/serveur/card/server-image";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import type { MyServerItem } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";

type Server = MyServerItem["server"];

/** The single most important thing to know about a server, if any. */
function stateOf(server: Server, now: number) {
  if (server.moderationStatus === "blocked") return { key: "blockedBadge", className: "text-red-700 dark:text-red-400" } as const;
  if (server.moderationStatus === "pending") return { key: "pendingBadge", className: "text-ink-muted" } as const;
  if (server.hiddenAt !== null) return { key: "hiddenBadge", className: "text-ink-muted" } as const;
  if (!isRecentlyPinged(server.lastOnlineAt, now)) return { key: "offlineStatus", className: "text-red-700 dark:text-red-400" } as const;
  if (!server.ownerVerifiedAt) return { key: "toVerify", className: "text-amber-700 dark:text-amber-400" } as const;
  return null;
}

interface ServerRowProps {
  server: Server;
  figures: ServerFigures | undefined;
  now: number;
  canChangeVisibility: boolean;
  canDelete: boolean;
  isBusy: boolean;
  onClaim: () => void;
  onVisibility: (hidden: boolean) => void;
  onDelete: () => void;
}

export function ServerRow(props: Readonly<ServerRowProps>) {
  const { server, figures, now, canChangeVisibility, canDelete, isBusy, onClaim, onVisibility, onDelete } = props;
  const t = useTranslations("Account.myServers");
  const format = useFormatter();
  const isHidden = server.hiddenAt !== null;
  const isPublic = !isHidden && server.moderationStatus === "approved";
  const state = stateOf(server, now);

  let action: { label: string; run: () => void } | undefined;
  if (state?.key === "toVerify") action = { label: t("verify"), run: onClaim };
  if (state?.key === "hiddenBadge" && canChangeVisibility) action = { label: t("unhide"), run: () => onVisibility(false) };

  return (
    <li className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3 p-4 lg:flex lg:gap-x-4">
      <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-10" />
      <div className="min-w-0 lg:flex-1">
        <p className="flex items-center gap-1.5 font-bold">
          <span className="min-w-0 break-words">{server.name}</span>
          {server.ownerVerifiedAt && <Image src="/images/icons/verified.webp" alt={t("verifiedBadge")} width={16} height={16} />}
        </p>
        <p className="text-sm break-all text-ink-muted">{server.address}</p>
        {state && (
          <p className={`text-sm font-semibold ${state.className}`}>
            {t(state.key)}
            {action && (
              <button type="button" disabled={isBusy} onClick={action.run} className="ml-2 cursor-pointer text-ink underline underline-offset-4 disabled:opacity-50">
                {action.label}
              </button>
            )}
          </p>
        )}
      </div>
      <Sparkline series={figures?.series ?? []} label={t("chart")} className="w-28 shrink-0 max-lg:hidden" />
      <dl className="flex justify-end gap-4 text-right">
        <Figure label={t("players")} value={format.number(server.lastPlayerCount ?? 0)} />
        {figures && <Figure label={t("monthVotes")} value={format.number(figures.monthlyVotes)} className="max-sm:hidden" />}
      </dl>
      <div className="col-span-3 flex gap-2 max-sm:*:flex-1">
        {isPublic && (
          <BlockButton asChild variant="stone" size="sm">
            <Link href={serverPath(server.id, server.name)} aria-label={`${t("view")} ${server.name}`}>
              {t("view")}
            </Link>
          </BlockButton>
        )}
        <BlockButton asChild size="sm">
          <Link href={`/servers/${server.id}/edit`} aria-label={`${t("edit")} ${server.name}`}>
            {t("edit")}
          </Link>
        </BlockButton>
        {canChangeVisibility && !isHidden && (
          <HoldButton
            size="sm"
            disabled={isBusy}
            aria-label={`${t("hide")} ${server.name}`}
            confirmMessage={t("hideConfirmMessage", { name: server.name })}
            onConfirm={() => onVisibility(true)}
          >
            {t("hide")}
          </HoldButton>
        )}
        {canDelete && (
          <HoldButton
            size="sm"
            disabled={isBusy}
            aria-label={`${t("delete")} ${server.name}`}
            confirmMessage={t("deleteConfirmMessage", { name: server.name })}
            onConfirm={onDelete}
          >
            {t("delete")}
          </HoldButton>
        )}
      </div>
    </li>
  );
}

function Figure({ label, value, className }: Readonly<{ label: string; value: string; className?: string }>) {
  return (
    <div className={cn("flex flex-col-reverse", className)}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}
