"use client";

import { Turnstile, isTurnstileEnabled } from "@/components/form/turnstile";
import { BlockButton } from "@/components/ui/block-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { reportLinkPage, type LinkReportReason } from "@/http/link-report";
import { inputClass } from "@/lib/form-classes";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";

const REASONS = ["phishing", "impersonation", "inappropriate_content", "other"] as const;

export function ReportButton({ handle }: Readonly<{ handle: string }>) {
  const t = useTranslations("Links.report");
  const [reason, setReason] = useState<LinkReportReason>("phishing");
  const [details, setDetails] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("sending");
    setError(null);
    try {
      await reportLinkPage(handle, {
        reason,
        details: details.trim() || undefined,
        turnstileToken: token ?? undefined,
      });
      setStatus("sent");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("error"));
      setStatus("idle");
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && setStatus("idle")}>
      <DialogTrigger className="hover:underline">{t("button")}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{status === "sent" ? t("sentTitle") : t("title")}</DialogTitle>
          <DialogDescription>{status === "sent" ? t("sentBody") : t("description")}</DialogDescription>
        </DialogHeader>
        {status !== "sent" && (
          <form onSubmit={submit} className="flex flex-col gap-3 text-sm">
            <label className="flex flex-col gap-1.5">
              {t("reasonLabel")}
              <select
                value={reason}
                onChange={(event) => setReason(event.target.value as LinkReportReason)}
                className={inputClass}
              >
                {REASONS.map((value) => (
                  <option key={value} value={value}>
                    {t(`reasons.${value}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              {t("detailsLabel")}
              <textarea
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                rows={3}
                maxLength={1000}
                className={cn(inputClass, "h-auto resize-none py-2")}
              />
            </label>
            <Turnstile onToken={setToken} />
            {error && <p className="text-red-700 dark:text-red-400">{error}</p>}
            <BlockButton type="submit" disabled={status === "sending" || (isTurnstileEnabled && !token)}>
              {t("submit")}
            </BlockButton>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
