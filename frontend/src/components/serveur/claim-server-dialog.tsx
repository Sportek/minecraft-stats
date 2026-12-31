"use client";

import { BlockButton } from "@/components/ui/block-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { ClaimSteps } from "./claim-steps";
import { useClaimFlow } from "./use-claim-flow";

interface ClaimServerDialogProps {
  serverId: number;
  serverName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Appelé une fois la propriété vérifiée (pour rafraîchir la page appelante). */
  onVerified?: () => void;
}

/**
 * Modale de revendication de propriété, contrôlée par l'appelant (bouton, bandeau,
 * page « Mes serveurs »). Purement présentationnelle : toute la logique vit dans
 * `useClaimFlow`. Trois preuves : MOTD (couverture max), DNS (sans coupure), manuelle.
 */
const ClaimServerDialog = ({
  serverId,
  serverName,
  open,
  onOpenChange,
  onVerified,
}: ClaimServerDialogProps) => {
  const t = useTranslations("Servers.claim");
  const flow = useClaimFlow(serverId, open, onVerified);

  const close = () => onOpenChange(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) flow.resetAll();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        {flow.done ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
              <Check className="h-7 w-7" />
            </div>
            <DialogTitle>
              {flow.done === "verified" ? t("success.verifiedTitle") : t("success.manualTitle")}
            </DialogTitle>
            <DialogDescription>
              {flow.done === "verified" ? t("success.verifiedBody") : t("success.manualBody")}
            </DialogDescription>
            <BlockButton variant="stone" size="sm" onClick={close} className="w-full">
              {t("close")}
            </BlockButton>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("dialogTitle", { name: serverName })}</DialogTitle>
              <DialogDescription>{t("dialogDescription")}</DialogDescription>
            </DialogHeader>

            <ClaimSteps flow={flow} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ClaimServerDialog;
