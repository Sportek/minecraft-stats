"use client";
import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import DashboardLayout from "@/components/account/dashboard-layout";
import ServerBoostVerdict from "@/components/admin/server-boost-verdict";
import EditServerForm from "@/components/form/edit-server-form";
import Loader from "@/components/loader";
import ServerEditHero from "@/components/serveur/server-edit-hero";
import VoteRewardsCard from "@/components/serveur/vote-rewards-card";
import { useAuth } from "@/contexts/auth";
import { Category, Server, ServerStat } from "@/types/server";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import useSWR from "swr";

const ServerEditPage = () => {
  const t = useTranslations("Servers");
  const { serverId } = useParams();
  const { user } = useAuth();

  const { data: server, isLoading, mutate } = useSWR<{ server: Server; stats: ServerStat[]; categories: Category[] }>(
    `${getBaseUrl()}/servers/${serverId}`,
    fetcher
  );

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-1 flex-col items-center justify-center py-10">
          <Loader message={t("edit.loading")} />
        </div>
      </DashboardLayout>
    );
  }

  if (!server) {
    return null;
  }

  return (
    <DashboardLayout>
      <ServerEditHero server={server.server} onChange={mutate} />

      {/* Server details */}
      <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex items-center gap-3 border-b border-border px-6 py-4">
          <Icon icon="material-symbols:edit-outline" className="h-5 w-5 shrink-0 text-foreground" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-foreground">{t("edit.detailsTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("edit.detailsSubtitle")}</p>
          </div>
        </div>
        <div className="px-6 py-5">
          <EditServerForm server={server.server} serverCategories={server.categories} updateServer={mutate} />
        </div>
      </section>

      {user && server.server.user?.id === user.id && server.server.ownerVerifiedAt !== null && (
        <VoteRewardsCard serverId={server.server.id} />
      )}

      {user?.role === "admin" && <ServerBoostVerdict server={server.server} onSaved={mutate} />}
    </DashboardLayout>
  );
};

export default ServerEditPage;
