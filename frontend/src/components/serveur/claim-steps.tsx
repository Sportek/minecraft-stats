"use client";

import { BlockButton } from "@/components/ui/block-button";
import { Checkbox } from "@/components/ui/checkbox";
import { inputClass, labelClass } from "@/lib/form-classes";
import { Check, Copy, ExternalLink, Globe, Loader2, MessageSquareText, ShieldCheck, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { TokenMethod, useClaimFlow } from "./use-claim-flow";

const DISCORD_USERNAME = "sportek";
const DISCORD_PROFILE_URL = "https://discord.com/users/231228861168222216";

const methodClass =
  "flex w-full cursor-pointer items-start gap-3 rounded-md border-2 border-navy bg-page p-3 text-left hover:bg-panel disabled:opacity-50";

/** The three proofs of ownership, without any surrounding window. */
export function ClaimSteps({ flow }: Readonly<{ flow: ReturnType<typeof useClaimFlow> }>) {
  const t = useTranslations("Servers.claim");

  // Bloc de vérification partagé MOTD/DNS : bouton « Vérifier » + état « en attente ».
  const verifyFooter = (method: TokenMethod) => (
    <>
      {flow.pending && (
        <div className="rounded-md border border-line bg-panel px-3 py-2 text-sm">
          <p className="font-medium text-ink">{t("pending.title")}</p>
          <p className="mt-0.5 text-ink-muted">{t(`pending.${method}`)}</p>
          {flow.verifying && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
              <Loader2 className="h-3 w-3 animate-spin" />
              {t("pending.auto")}
            </p>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <BlockButton variant="stone" size="sm" onClick={flow.resetToChoose}>
          {t("back")}
        </BlockButton>
        <BlockButton
          size="sm"
          onClick={() => flow.attempt(method)}
          disabled={flow.verifying}
        >
          {flow.verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {flow.pending ? t("recheck") : t("verify")}
        </BlockButton>
      </div>
    </>
  );

  return (
    <>
      {flow.step === "choose" && (
        <div className="flex flex-col gap-3">
          {flow.pendingManual && (
            <p className="rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink-muted">
              {t("status.pendingManual")}
            </p>
          )}

          <button
            type="button"
            onClick={() => flow.generate("motd")}
            disabled={flow.loading}
            className={methodClass}
          >
            <MessageSquareText className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
            <span className="flex flex-col">
              <span className="flex items-center gap-2 font-medium">
                {t("method.motd.title")}
                <span className="rounded bg-sky px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink">
                  {t("recommended")}
                </span>
              </span>
              <span className="text-sm text-ink-muted">{t("method.motd.subtitle")}</span>
            </span>
          </button>

          {flow.dnsAvailable && (
            <button
              type="button"
              onClick={() => flow.generate("dns")}
              disabled={flow.loading}
              className={methodClass}
            >
              <Globe className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
              <span className="flex flex-col">
                <span className="font-medium">{t("method.dns.title")}</span>
                <span className="text-sm text-ink-muted">{t("method.dns.subtitle")}</span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => flow.setStep("manual")}
            className={methodClass}
          >
            <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
            <span className="flex flex-col">
              <span className="font-medium">{t("method.manual.title")}</span>
              <span className="text-sm text-ink-muted">{t("method.manual.subtitle")}</span>
            </span>
          </button>
        </div>
      )}

      {flow.step === "motd" && flow.motd && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">{t("motd.intro")}</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded bg-panel px-2 py-1.5 font-mono text-xs">
              {flow.motd.value}
            </code>
            <BlockButton variant="stone" size="sm" onClick={() => flow.copy(flow.motd!.value)} className="shrink-0">
              {flow.copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {flow.copied ? t("copied") : t("copy")}
            </BlockButton>
          </div>
          <p className="text-xs text-ink-muted">{t("motd.hint")}</p>
          {verifyFooter("motd")}
        </div>
      )}

      {flow.step === "dns" && flow.dns && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">{t("dns.intro")}</p>
          <div className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">{t("dns.recordType")}</span>
              <code className="font-mono">{flow.dns.recordType}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">{t("dns.recordName")}</span>
              <code className="font-mono">{flow.dns.recordName ?? "@"}</code>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-ink-muted">{t("dns.recordValue")}</span>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-background px-2 py-1 font-mono text-xs">
                  {flow.dns.recordValue}
                </code>
                <BlockButton variant="stone" size="sm" onClick={() => flow.copy(flow.dns!.recordValue)} className="shrink-0">
                  {flow.copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {flow.copied ? t("copied") : t("copy")}
                </BlockButton>
              </div>
            </div>
          </div>
          <p className="text-xs text-ink-muted">{t("dns.hint")}</p>
          {verifyFooter("dns")}
        </div>
      )}

      {flow.step === "manual" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">{t("manual.intro")}</p>
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="claim-evidence">{t("manual.evidenceLabel")}</label>
            <textarea
              id="claim-evidence"
              value={flow.evidence}
              onChange={(event) => flow.setEvidence(event.target.value)}
              placeholder={t("manual.evidencePlaceholder")}
              rows={4}
              maxLength={2000}
              className={`${inputClass} h-auto resize-none py-2`}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="claim-url">{t("manual.urlLabel")}</label>
            <input
              className={inputClass}
              id="claim-url"
              value={flow.evidenceUrl}
              onChange={(event) => flow.setEvidenceUrl(event.target.value)}
              placeholder={t("manual.urlPlaceholder")}
              type="url"
            />
          </div>
          <div className="flex flex-col gap-3 rounded-md border border-line bg-panel p-3">
            <p className="text-sm font-medium text-ink">{t("manual.discordTitle")}</p>
            <p className="text-sm text-ink-muted">
              {t("manual.discordBody", { username: DISCORD_USERNAME })}
            </p>
            <a
              href={DISCORD_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-sm text-ink underline-offset-4 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t("manual.discordProfile")}
            </a>
            <label className="flex items-start gap-2 text-sm text-ink">
              <Checkbox
                checked={flow.discordFriendConfirmed}
                onCheckedChange={(value) => flow.setDiscordFriendConfirmed(value === true)}
                className="mt-0.5"
              />
              <span>{t("manual.discordConfirm", { username: DISCORD_USERNAME })}</span>
            </label>
          </div>
          <div className="flex gap-2">
            <BlockButton variant="stone" size="sm" onClick={flow.resetToChoose}>
              {t("back")}
            </BlockButton>
            <BlockButton
              size="sm"
              onClick={flow.submitManual}
              disabled={
                flow.loading ||
                flow.evidence.trim().length < 10 ||
                !flow.discordFriendConfirmed
              }
    >
              {flow.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
              {t("manual.submit")}
            </BlockButton>
          </div>
        </div>
      )}
    </>
  );
}
