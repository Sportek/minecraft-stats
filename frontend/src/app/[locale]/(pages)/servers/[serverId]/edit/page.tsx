"use client";

import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import DashboardLayout from "@/components/account/dashboard-layout";
import { settingsCardClass, SettingsRow } from "@/components/account/settings-row";
import ServerBoostVerdict from "@/components/admin/server-boost-verdict";
import Loader from "@/components/loader";
import { DetailsForm } from "@/components/server-manage/details-form";
import { ImageField } from "@/components/server-manage/image-field";
import { Ownership } from "@/components/server-manage/ownership";
import { Removal } from "@/components/server-manage/removal";
import VoteRewards from "@/components/serveur/vote-rewards";
import { useAuth } from "@/contexts/auth";
import { Category, Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import useSWR from "swr";

const ServerEditPage = () => {
  const t = useTranslations("Servers");
  const { serverId } = useParams();
  const { user } = useAuth();

  const { data, isLoading, mutate } = useSWR<{ server: Server; categories: Category[] }>(
    `${getBaseUrl()}/servers/${serverId}`,
    fetcher
  );

  if (isLoading) {
    return (
      <DashboardLayout>
        <Loader message={t("edit.loading")} />
      </DashboardLayout>
    );
  }

  if (!data) return null;

  const { server, categories } = data;
  const isAdmin = user?.role === "admin";
  const isOwner = user !== null && server.user?.id === user.id;
  const isVerified = server.ownerVerifiedAt !== null;
  const isVerifiedOwner = isOwner && isVerified;

  const ownership = !isVerified && (
    <SettingsRow title={t("edit.ownership")}>
      <Ownership serverId={server.id} onVerified={() => void mutate()} />
    </SettingsRow>
  );

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-extrabold tracking-tight break-words">{t("edit.title", { name: server.name })}</h1>

      <div className={settingsCardClass}>
        {ownership}
        <SettingsRow title={t("edit.imageTitle")}>
          <ImageField server={server} canEdit={isAdmin || isVerifiedOwner} onChange={() => void mutate()} />
        </SettingsRow>
        <SettingsRow title={t("edit.detailsTitle")}>
          <DetailsForm key={server.id} server={server} serverCategories={categories} onSaved={() => void mutate()} />
        </SettingsRow>
        <SettingsRow title={t("voteRewards.title")}>
          {isVerifiedOwner ? <VoteRewards serverId={server.id} /> : <p className="text-sm text-ink-muted">{t("edit.rewardsLocked")}</p>}
        </SettingsRow>
        <Removal server={server} canChangeVisibility={isAdmin || isVerifiedOwner} canDelete={isAdmin} onChange={() => void mutate()} />
      </div>

      {isAdmin && <ServerBoostVerdict server={server} onSaved={mutate} />}
    </DashboardLayout>
  );
};

export default ServerEditPage;
