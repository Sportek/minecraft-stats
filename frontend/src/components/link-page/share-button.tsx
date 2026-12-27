"use client";

import { Button } from "@/components/ui/button";
import { Check, Share } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

export function ShareButton({ url, title }: Readonly<{ url: string; title: string }>) {
  const t = useTranslations("Links");
  const [copied, setCopied] = useState(false);

  const share = async () => {
    if (navigator.share) {
      // Rejects when the visitor closes the share sheet.
      await navigator.share({ url, title }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="outline" size="icon" className="size-11 bg-card" onClick={share} aria-label={t("share")}>
      {copied ? <Check className="size-4" /> : <Share className="size-4" />}
    </Button>
  );
}
