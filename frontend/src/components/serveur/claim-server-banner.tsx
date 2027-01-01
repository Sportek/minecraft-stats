"use client";

import { groupClass, ruleClass } from "@/components/serveur/page/panel";
import { BlockButton } from "@/components/ui/block-button";
import { PixelTick } from "@/components/ui/pixel-tick";
import { useAuth } from "@/contexts/auth";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import ClaimServerDialog from "./claim-server-dialog";

interface ClaimServerBannerProps {
  serverId: number;
  serverName: string;
  verified: boolean;
}

const ClaimServerBanner = ({ serverId, serverName, verified }: ClaimServerBannerProps) => {
  const t = useTranslations("Servers.claim");
  const { isLoggedIn } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (verified) return null;

  const handleClick = () => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setOpen(true);
  };

  return (
    <section className={cn(groupClass, ruleClass, "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:p-4")}>
      <div className="flex items-center gap-3">
        <PixelTick className="size-6 text-ink-muted opacity-70" />
        <div>
          <p className="font-bold">{t("banner.title")}</p>
          <p className="text-sm text-ink-muted">{t("banner.subtitle")}</p>
        </div>
      </div>
      <BlockButton variant="stone" size="sm" onClick={handleClick} className="shrink-0">
        {t("button")}
      </BlockButton>

      <ClaimServerDialog
        serverId={serverId}
        serverName={serverName}
        open={open}
        onOpenChange={setOpen}
        onVerified={() => router.refresh()}
      />
    </section>
  );
};

export default ClaimServerBanner;
