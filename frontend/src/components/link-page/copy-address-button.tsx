"use client";

import { BlockButton } from "@/components/ui/block-button";
import { recordServerEvent } from "@/http/server-event";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function CopyAddressButton({ serverId, address }: Readonly<{ serverId: number; address: string }>) {
  const t = useTranslations("Links");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    recordServerEvent(serverId, "copy");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <BlockButton size="sm" variant="stone" onClick={copy} className="[&_.block-btn-face]:px-2">
      <span aria-live="polite">{copied ? t("copied") : t("copyAddress")}</span>
    </BlockButton>
  );
}
