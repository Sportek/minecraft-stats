"use client";

import ClaimServerDialog from "@/components/serveur/claim-server-dialog";
import { BlockButton } from "@/components/ui/block-button";
import { PixelTick } from "@/components/ui/pixel-tick";
import { useRouter } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function Sent({ server, onAgain }: Readonly<{ server: Server; onAgain: () => void }>) {
  const t = useTranslations("AddServer.done");
  const router = useRouter();
  const [isClaimOpen, setClaimOpen] = useState(false);

  return (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-green-700 dark:text-green-400">
        <PixelTick className="size-5" />
        {t("title")}
      </h2>
      <p>{t("text", { name: server.name })}</p>
      <div className="border-t border-line pt-4">
        <p className="text-lg font-bold">{t("ownTitle")}</p>
        <p className="text-sm text-ink-muted">{t("ownText")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <BlockButton onClick={() => setClaimOpen(true)} className="max-sm:w-full">
          {t("claim")}
        </BlockButton>
        <BlockButton variant="stone" onClick={onAgain} className="max-sm:w-full">
          {t("again")}
        </BlockButton>
      </div>

      <ClaimServerDialog
        serverId={server.id}
        serverName={server.name}
        open={isClaimOpen}
        onOpenChange={setClaimOpen}
        onVerified={() => router.push(serverPath(server.id, server.name))}
      />
    </div>
  );
}
