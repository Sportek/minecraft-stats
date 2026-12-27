"use client";

import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function CopyAddressButton({ address }: Readonly<{ address: string }>) {
  const t = useTranslations("Links");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="accent" size="lg" className="flex-1" onClick={copy}>
      <span aria-live="polite">{copied ? t("copied") : t("copyAddress")}</span>
    </Button>
  );
}
