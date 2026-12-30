"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { settingsCardClass, SettingsRow } from "@/components/account/settings-row";
import ServerBoostVerdict from "@/components/admin/server-boost-verdict";
import Loader from "@/components/loader";
import ServerImage from "@/components/serveur/card/server-image";
import { DetailsForm } from "@/components/server-manage/details-form";
import { ImageField } from "@/components/server-manage/image-field";
import { Ownership } from "@/components/server-manage/ownership";
import { Removal } from "@/components/server-manage/removal";
import { useManagedServer } from "@/components/server-manage/use-managed-server";
import VoteRewards from "@/components/serveur/vote-rewards";
import { BlockButton } from "@/components/ui/block-button";
import { PixelTick } from "@/components/ui/pixel-tick";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useRef } from "react";

const ServerEditPage = () => {
  const t = useTranslations("Servers");
  const account = useTranslations("Account.myServers");
  const serverId = Number(useParams().serverId);
  const { data, isAdmin, isOwner, isLoading, refresh } = useManagedServer(serverId);
  // The pressed button is replaced after hiding or showing: focus goes back to the title.
  const titleRef = useRef<HTMLHeadingElement>(null);

  if (isLoading) {
    return (
      <DashboardLayout>
        <Loader message={t("edit.loading")} />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <p>{t("edit.unavailable")}</p>
      </DashboardLayout>
    );
  }

  const { server, categories } = data;
  const isVerified = server.ownerVerifiedAt !== null;
  const isVerifiedOwner = isOwner && isVerified;

  const ownership = isOwner && !isVerified && (
    <SettingsRow title={t("edit.ownership")}>
      <Ownership serverId={server.id} onVerified={() => void refresh()} />
    </SettingsRow>
  );

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center gap-3">
        <ServerImage key={server.imageUrl} imageUrl={server.imageUrl} name={server.name} className="size-10 rounded-md" />
        <div className="min-w-0 flex-1">
          <h1 ref={titleRef} tabIndex={-1} className="text-2xl font-extrabold tracking-tight break-words outline-none sm:text-3xl">
            {server.name}
          </h1>
          <p className="text-sm break-all text-ink-muted">{server.address.toLowerCase()}</p>
        </div>
        {server.hiddenAt === null && (
          <BlockButton asChild variant="stone" size="sm" className="max-sm:w-full">
            <Link href={serverPath(server.id, server.name)}>{account("view")}</Link>
          </BlockButton>
        )}
      </div>

      <div className={settingsCardClass}>
        {ownership}
        <SettingsRow title={t("edit.imageTitle")}>
          <ImageField server={server} canEdit={isAdmin || isVerifiedOwner} onChange={() => void refresh()} />
        </SettingsRow>
        <SettingsRow title={t("edit.detailsTitle")}>
          <DetailsForm key={server.id} server={server} serverCategories={categories} onSaved={() => void refresh()} />
        </SettingsRow>
        {isOwner && (
          <SettingsRow title={t("voteRewards.title")}>
            {isVerified ? <VoteRewards serverId={server.id} /> : <p className="text-sm text-ink-muted">{t("edit.rewardsLocked")}</p>}
          </SettingsRow>
        )}
        {isVerified && (
          <SettingsRow title={t("edit.ownership")}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <PixelTick className="text-green-700 dark:text-green-400" />
              {t("claim.verifiedBadge")}
            </p>
          </SettingsRow>
        )}
        <Removal
          server={server}
          canChangeVisibility={isAdmin || isVerifiedOwner}
          canDelete={isAdmin}
          onChange={() => void refresh()}
          onVisibilityChange={() => titleRef.current?.focus()}
        />
      </div>

      {isAdmin && <ServerBoostVerdict server={server} onSaved={() => void refresh()} />}
    </DashboardLayout>
  );
};

export default ServerEditPage;
