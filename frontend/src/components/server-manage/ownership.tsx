"use client";

import { ClaimSteps } from "@/components/serveur/claim-steps";
import { useClaimFlow } from "@/components/serveur/use-claim-flow";
import { useTranslations } from "next-intl";

/** The claim, open in the page rather than in a window. */
export function Ownership({ serverId, onVerified }: Readonly<{ serverId: number; onVerified: () => void }>) {
  const t = useTranslations("Servers.claim");
  const flow = useClaimFlow(serverId, true, onVerified);

  if (flow.done) {
    return (
      <div aria-live="polite">
        <p className="font-bold">{flow.done === "verified" ? t("success.verifiedTitle") : t("success.manualTitle")}</p>
        <p className="text-sm text-ink-muted">{flow.done === "verified" ? t("success.verifiedBody") : t("success.manualBody")}</p>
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
