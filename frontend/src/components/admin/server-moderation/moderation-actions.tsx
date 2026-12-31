import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import type { ModerationVerdict, Server } from "@/types/server";
import { Ban, Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface ModerationActionsProps {
  serverName: string;
  status: Server["moderationStatus"];
  acting: boolean;
  onVerdict: (verdict: ModerationVerdict) => void;
}

/** Approuver / débloquer / bloquer, selon le statut courant du serveur. */
const ModerationActions = ({ serverName, status, acting, onVerdict }: ModerationActionsProps) => {
  const t = useTranslations("Admin.serversPending");

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" && (
        <BlockButton variant="stone" size="sm"
          onClick={() => onVerdict("approved")}
          disabled={acting}
        >
          {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {status === "blocked" ? t("verdictUnblock") : t("verdictApprove")}
        </BlockButton>
      )}
      {status !== "blocked" && (
        <HoldButton
          size="sm"
          disabled={acting}
          confirmMessage={t("confirmBlock", { server: serverName })}
          onConfirm={() => onVerdict("blocked")}
        >
          <Ban className="h-4 w-4" />
          {t("verdictBlock")}
        </HoldButton>
      )}
    </div>
  );
};

export default ModerationActions;
