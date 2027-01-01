"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import Loader from "@/components/loader";
import ServerImage from "@/components/serveur/card/server-image";
import { useManagedServer } from "@/components/server-manage/use-managed-server";
import { BlockButton } from "@/components/ui/block-button";
import { PixelTick } from "@/components/ui/pixel-tick";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { Ref } from "react";

type ManagedServer = ReturnType<typeof useManagedServer> & { data: NonNullable<ReturnType<typeof useManagedServer>["data"]> };

interface ManagedServerShellProps {
  serverId: number;
  tab: "details" | "clicks";
  titleRef?: Ref<HTMLHeadingElement>;
  actions?: (managed: ManagedServer) => React.ReactNode;
  children: (managed: ManagedServer) => React.ReactNode;
}

export function ManagedServerShell({ serverId, tab, titleRef, actions, children }: Readonly<ManagedServerShellProps>) {
  const t = useTranslations("Servers.edit");
  const account = useTranslations("Account.myServers");
  const claim = useTranslations("Servers.claim");
  const managed = useManagedServer(serverId);
  const { data, isLoading } = managed;

  if (isLoading) {
    return (
      <DashboardLayout>
        <Loader message={t("loading")} />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <p>{t("unavailable")}</p>
      </DashboardLayout>
    );
  }

  const { server } = data;
  const tabs = [
    { id: "details", href: `/servers/${server.id}/edit`, label: t("detailsTitle") },
    { id: "clicks", href: `/servers/${server.id}/edit/clicks`, label: t("clicksTitle") },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center gap-3">
        <ServerImage key={server.imageUrl} imageUrl={server.imageUrl} name={server.name} className="size-10 rounded-md" />
        <div className="min-w-0 flex-1">
          <h1 ref={titleRef} tabIndex={-1} className="text-2xl font-extrabold tracking-tight break-words outline-none sm:text-3xl">
            {server.name}
            {server.ownerVerifiedAt !== null && (
              <span role="img" aria-label={claim("verifiedBadge")} className="ml-2 inline-block text-green-700 dark:text-green-400">
                <PixelTick />
              </span>
            )}
          </h1>
          <p className="text-sm break-all text-ink-muted">{server.address.toLowerCase()}</p>
        </div>
        {server.hiddenAt === null && (
          <BlockButton asChild variant="stone" size="sm" className="max-sm:w-full">
            <Link href={serverPath(server.id, server.name)}>{account("view")}</Link>
          </BlockButton>
        )}
      </div>

      <div className="flex flex-col gap-6 border-line max-sm:mb-1 sm:gap-3.5 sm:flex-row sm:items-end sm:justify-between sm:border-b">
        <nav aria-label={t("tabs")} className="flex gap-1 max-sm:border-b max-sm:border-line">
          {tabs.map((entry) => (
            <Link
              key={entry.id}
              href={entry.href}
              aria-current={entry.id === tab ? "page" : undefined}
              className={cn(
                "-mb-px border-b-4 px-3.5 py-2.5 text-center font-bold max-sm:flex-1",
                entry.id === tab ? "border-data text-ink" : "border-transparent text-ink-muted hover:text-ink"
              )}
            >
              {entry.label}
            </Link>
          ))}
        </nav>
        <div className="empty:hidden sm:pb-2.5">{actions?.({ ...managed, data })}</div>
      </div>

      {children({ ...managed, data })}
    </DashboardLayout>
  );
}
