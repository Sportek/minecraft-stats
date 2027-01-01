"use client";

import { cn } from "@/lib/utils";
import { groupClass } from "@/components/serveur/page/panel";
import { useRef, useState } from "react";
import useSWR from "swr";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/contexts/auth";
import { getMyServers, MyServerItem, setServerVisibility } from "@/http/server";
import DashboardLayout from "@/components/account/dashboard-layout";
import { ServerRow } from "@/components/account/server-row";
import { toServerRow } from "@/components/rankings/server-row";
import { getServersByIds } from "@/http/rankings";
import ClaimServerDialog from "@/components/serveur/claim-server-dialog";
import { BlockButton } from "@/components/ui/block-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";

const MyServersPage = () => {
  const t = useTranslations("Account");
  const { user, getToken } = useAuth();
  const token = getToken();
  const isAdmin = user?.role === "admin";
  const { toast } = useToast();

  const {
    data: servers,
    isLoading,
    mutate,
  } = useSWR<MyServerItem[]>(token ? ["my-servers", token] : null, () => getMyServers(token ?? ""));

  const [isBusy, setBusy] = useState(false);
  // The pressed button leaves with the action: focus goes back to the top of the list.
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Serveur dont on ouvre la modale de vérification de propriété.
  const [claimTarget, setClaimTarget] = useState<MyServerItem | null>(null);

  const unhide = async (item: MyServerItem) => {
    setBusy(true);
    try {
      await setServerVisibility(item.server.id, false, token ?? "");
      toast({ title: t("myServers.shownToastTitle"), variant: "success" });
      await mutate();
      titleRef.current?.focus();
    } catch (error) {
      toast({
        title: t("myServers.visibilityErrorTitle"),
        description: error instanceof Error ? error.message : undefined,
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const list = servers ?? [];
  const [now] = useState(() => Date.now());
  // Votes and curves only exist for public servers: the others keep their player count alone.
  const ids = list.map((item) => item.server.id);
  const { data: rankings } = useSWR(ids.length ? ["my-server-figures", ids.join()] : null, () => getServersByIds(ids));
  const figures = new Map(rankings?.data.map((entry) => [entry.server.id, toServerRow(entry, now)]));

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-5 sm:gap-3">
        <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight outline-none">{t("myServers.title")}</h1>
        <BlockButton asChild size="sm" className="max-sm:w-full">
          <Link href="/account/add-server">{t("myServers.addServer")}</Link>
        </BlockButton>
      </div>

      {isLoading && <Skeleton className="h-24 w-full" />}

      {!isLoading && list.length === 0 && (
        <div className={cn(groupClass, "py-12 text-center sm:px-6")}>
          <p className="font-bold">{t("myServers.emptyTitle")}</p>
          <p className="text-sm text-ink-muted">{t("myServers.emptyDescription")}</p>
        </div>
      )}

      {list.length > 0 && (
        <ul className="divide-y divide-line border-t-2 border-line sm:rounded-lg sm:border sm:bg-tile">
          {list.map((item) => (
            <ServerRow
              key={item.server.id}
              server={item.server}
              figures={figures.get(item.server.id)}
              now={now}
              canChangeVisibility={item.server.ownerVerifiedAt !== null || isAdmin}
              isBusy={isBusy}
              onClaim={() => setClaimTarget(item)}
              onUnhide={() => void unhide(item)}
            />
          ))}
        </ul>
      )}

      {claimTarget && (
        <ClaimServerDialog
          serverId={claimTarget.server.id}
          serverName={claimTarget.server.name}
          open
          onOpenChange={(open) => !open && setClaimTarget(null)}
          onVerified={() => mutate()}
        />
      )}
    </DashboardLayout>
  );
};

export default MyServersPage;
