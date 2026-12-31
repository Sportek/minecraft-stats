"use client";

import { settingsCardClass, SettingsRow } from "@/components/account/settings-row";
import ServerBoostVerdict from "@/components/admin/server-boost-verdict";
import { DetailsForm } from "@/components/server-manage/details-form";
import { ImageField } from "@/components/server-manage/image-field";
import { ManagedServerShell } from "@/components/server-manage/managed-server-shell";
import { Ownership } from "@/components/server-manage/ownership";
import { Removal } from "@/components/server-manage/removal";
import VoteRewards from "@/components/serveur/vote-rewards";
import { PixelTick } from "@/components/ui/pixel-tick";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useRef } from "react";

const ServerEditPage = () => {
  const t = useTranslations("Servers");
  const serverId = Number(useParams().serverId);
  // The pressed button is replaced after hiding or showing: focus goes back to the title.
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <ManagedServerShell serverId={serverId} tab="details" titleRef={titleRef}>
      {({ data: { server, categories }, isAdmin, isOwner, refresh }) => {
        const isVerified = server.ownerVerifiedAt !== null;
        const isVerifiedOwner = isOwner && isVerified;

        return (
          <>
            <div className={settingsCardClass}>
              {isOwner && !isVerified && (
                <SettingsRow title={t("edit.ownership")}>
                  <Ownership serverId={server.id} onVerified={() => void refresh()} />
                </SettingsRow>
              )}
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
          </>
        );
      }}
    </ManagedServerShell>
  );
};

export default ServerEditPage;
