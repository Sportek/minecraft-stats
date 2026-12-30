"use client";

import { ClaimSteps } from "@/components/serveur/claim-steps";
import { useClaimFlow } from "@/components/serveur/use-claim-flow";
import { useToast } from "@/components/ui/use-toast";
import { useTranslations } from "next-intl";

/** The claim, open in the page rather than in a window. */
export function Ownership({ serverId, onVerified }: Readonly<{ serverId: number; onVerified: () => void }>) {
  const t = useTranslations("Servers.claim");
  const { toast } = useToast();
  // The row leaves once verified, so the confirmation is a toast.
  const flow = useClaimFlow(serverId, true, () => {
    toast({ title: t("success.verifiedTitle"), description: t("success.verifiedBody"), variant: "success" });
    onVerified();
  });

  if (flow.done === "manual") {
    return (
      <div aria-live="polite">
        <p className="font-bold">{t("success.manualTitle")}</p>
        <p className="text-sm text-ink-muted">{t("success.manualBody")}</p>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-ink-muted">{t("dialogDescription")}</p>
      <ClaimSteps flow={flow} />
    </>
  );
}
