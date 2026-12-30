"use client";

import ServerImage from "@/components/serveur/card/server-image";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import type { MyServerItem } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

const ONLINE_WINDOW_MS = 1000 * 60 * 30;

const isOnline = (lastOnlineAt: Date | null) =>
  lastOnlineAt ? Date.now() - new Date(lastOnlineAt).getTime() < ONLINE_WINDOW_MS : false;

interface ServerRowProps {
  server: MyServerItem["server"];
  canChangeVisibility: boolean;
  canDelete: boolean;
  isBusy: boolean;
  onClaim: () => void;
  onVisibility: (hidden: boolean) => void;
  onDelete: () => void;
}

export function ServerRow(props: Readonly<ServerRowProps>) {
  const { server, canChangeVisibility, canDelete, isBusy, onClaim, onVisibility, onDelete } = props;
  const t = useTranslations("Account.myServers");
  const format = useFormatter();
  const isHidden = server.hiddenAt !== null;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-10" />
      <div className="min-w-0 flex-1 basis-48">
        <Link href={serverPath(server.id, server.name)} className="font-bold break-words underline-offset-4 hover:underline">
          {server.name}
        </Link>
        <p className="text-sm break-all text-ink-muted">{server.address}</p>
        {server.moderationStatus === "blocked" && <State className="text-red-700 dark:text-red-400">{t("blockedBadge")}</State>}
        {server.moderationStatus === "pending" && <State>{t("pendingBadge")}</State>}
        {!isOnline(server.lastOnlineAt) && <State>{t("offlineStatus")}</State>}
        {isHidden && (
          <State action={canChangeVisibility && <TextAction disabled={isBusy} onClick={() => onVisibility(false)}>{t("unhide")}</TextAction>}>
            {t("hiddenBadge")}
          </State>
        )}
        {!server.ownerVerifiedAt && <State action={<TextAction onClick={onClaim}>{t("verify")}</TextAction>}>{t("toVerify")}</State>}
      </div>
      <p className="max-sm:w-full max-sm:pl-14 sm:text-right">
        <span className="block font-extrabold tabular-nums">{format.number(server.lastPlayerCount ?? 0)}</span>
        <span className="block text-xs text-ink-muted">{t("peak", { count: format.number(server.peakPlayerCount ?? 0) })}</span>
      </p>
      <div className="flex flex-wrap gap-2 max-sm:w-full">
        <BlockButton asChild variant="stone" size="sm">
          <Link href={`/servers/${server.id}/edit`}>{t("edit")}</Link>
        </BlockButton>
        {canChangeVisibility && !isHidden && (
          <HoldButton size="sm" disabled={isBusy} onConfirm={() => onVisibility(true)}>
            {t("hide")}
          </HoldButton>
        )}
        {canDelete && (
          <HoldButton size="sm" disabled={isBusy} onConfirm={onDelete}>
            {t("delete")}
          </HoldButton>
        )}
      </div>
    </li>
  );
}

function State({ children, action, className }: Readonly<{ children: ReactNode; action?: ReactNode; className?: string }>) {
  return (
    <p className={`text-sm font-semibold ${className ?? ""}`}>
      {children} {action}
    </p>
  );
}

function TextAction(props: Readonly<{ children: ReactNode; disabled?: boolean; onClick: () => void }>) {
  return <button type="button" className="cursor-pointer underline underline-offset-4 disabled:opacity-50" {...props} />;
}
