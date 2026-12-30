"use client";

import { SettingsRow } from "@/components/account/settings-row";
import { useServerAction } from "@/components/server-manage/use-server-action";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { deleteServer, setServerVisibility } from "@/http/server";
import { useRouter } from "@/i18n/navigation";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";

interface RemovalProps {
  server: Server;
  canChangeVisibility: boolean;
  canDelete: boolean;
  onChange: () => void;
  onVisibilityChange: () => void;
}

/** Hiding and deleting, the two ways a server leaves the site. */
export function Removal({ server, canChangeVisibility, canDelete, onChange, onVisibilityChange }: Readonly<RemovalProps>) {
  const t = useTranslations("Account.myServers");
  const edit = useTranslations("Servers.edit");
  const router = useRouter();
  const { isBusy, run } = useServerAction();
  const isHidden = server.hiddenAt !== null;

  const setHidden = async (hidden: boolean) => {
    const changed = await run(
      (token) => setServerVisibility(server.id, hidden, token),
      t(hidden ? "hiddenToastTitle" : "shownToastTitle"),
      t("visibilityErrorTitle")
    );
    if (!changed) return;
    onChange();
    onVisibilityChange();
  };

  const remove = async () => {
    const removed = await run((token) => deleteServer(server.id, token), t("removedTitle"), t("removeErrorTitle"));
    if (!removed) return;
    router.replace("/account/my-servers");
    onChange();
  };

  return (
    <>
      {canChangeVisibility && (
        <SettingsRow title={edit("visibility")}>
          <p className="text-sm text-ink-muted">{t(isHidden ? "hiddenBadge" : "hideNote")}</p>
          {isHidden ? (
            <BlockButton size="sm" variant="stone" disabled={isBusy} onClick={() => void setHidden(false)}>
              {t("unhide")}
            </BlockButton>
          ) : (
            <HoldButton size="sm" disabled={isBusy} confirmMessage={t("hideConfirmMessage", { name: server.name })} onConfirm={() => void setHidden(true)}>
              {t("holdToHide")}
            </HoldButton>
          )}
        </SettingsRow>
      )}
      {canDelete && (
        <SettingsRow title={edit("deletion")}>
          <HoldButton size="sm" disabled={isBusy} confirmMessage={t("deleteConfirmMessage", { name: server.name })} onConfirm={() => void remove()}>
            {t("holdToDelete")}
          </HoldButton>
        </SettingsRow>
      )}
    </>
  );
}
