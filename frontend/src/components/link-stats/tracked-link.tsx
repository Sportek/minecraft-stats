"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslations } from "next-intl";
import { useState } from "react";

const toSource = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/\s/g, "-")
    .replace(/[^a-z0-9_-]/g, "");

export function TrackedLink({ pageUrl }: Readonly<{ pageUrl: string }>) {
  const t = useTranslations("LinkStats");
  const [source, setSource] = useState("");
  const [copied, setCopied] = useState(false);
  const link = source ? `${pageUrl}?src=${source}` : pageUrl;

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("trackedHelp")}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label={t("trackedLabel")}
          placeholder={t("trackedPlaceholder")}
          value={source}
          maxLength={40}
          onChange={(event) => setSource(toSource(event.target.value))}
          className="sm:max-w-xs"
        />
        <Button variant="accent" onClick={copy}>
          <span aria-live="polite">{copied ? t("copied") : t("copyLink")}</span>
        </Button>
      </div>
      <p className="break-all font-mono text-sm">{link}</p>
      <p className="text-xs text-muted-foreground">{t("privacy")}</p>
    </div>
  );
}
