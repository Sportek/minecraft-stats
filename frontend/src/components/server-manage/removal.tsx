"use client";

import { SettingsRow } from "@/components/account/settings-row";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { deleteServer, setServerVisibility } from "@/http/server";
import { useRouter } from "@/i18n/navigation";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { useState } from "react";

interface RemovalProps {
  server: Server;
  canChangeVisibility: boolean;
  canDelete: boolean;
  onChange: () => void;
}

/** Hiding and deleting, the two ways a server leaves the site. */
export function Removal({ server, canChangeVisibility, canDelete, onChange }: Readonly<RemovalProps>) {
  const t = useTranslations("Account.myServers");
  const edit = useTranslations("Servers.edit");
  const router = useRouter();
  const { getToken } = useAuth();
  const { toast } = useToast();
  const [isBusy, setBusy] = useState(false);
  const isHidden = server.hiddenAt !== null;

  const run = async (action: (token: string) => Promise<unknown>, done: string, failed: string, after: () => void) => {
    setBusy(true);
    try {
      await action(getToken() ?? "");
      toast({ title: done, variant: "success" });
      after();
    } catch (error) {
      toast({ title: failed, description: error instanceof Error ? error.message : undefined, variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const setHidden = (hidden: boolean) =>
    void run(
      (token) => setServerVisibility(server.id, hidden, token),
      t(hidden ? "hiddenToastTitle" : "shownToastTitle"),
      t("visibilityErrorTitle"),
      onChange
    );

  const remove = () =>
    void run(
      (token) => deleteServer(server.id, token),
      t("removedTitle"),
      t("removeErrorTitle"),
      () => router.replace("/account/my-servers")
    );

  return (
    <>
      {canChangeVisibility && (
        <SettingsRow title={edit("visibility")}>
          <p className="text-sm text-ink-muted">{t(isHidden ? "hiddenBadge" : "hideNote")}</p>
          {isHidden ? (
            <BlockButton size="sm" variant="stone" disabled={isBusy} onClick={() => setHidden(false)}>
              {t("unhide")}
            </BlockButton>
          ) : (
            <HoldButton size="sm" disabled={isBusy} confirmMessage={t("hideConfirmMessage", { name: server.name })} onConfirm={() => setHidden(true)}>
              {t("holdToHide")}
            </HoldButton>
          )}
        </SettingsRow>
      )}
      {canDelete && (
        <SettingsRow title={edit("deletion")}>
          <HoldButton size="sm" disabled={isBusy} confirmMessage={t("deleteConfirmMessage", { name: server.name })} onConfirm={remove}>
            {t("holdToDelete")}
          </HoldButton>
        </SettingsRow>
      )}
    </>
  );
}
