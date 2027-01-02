"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { settingsCardClass, SettingsRow } from "@/components/account/settings-row";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { createApiToken, getApiTokens, revokeApiToken } from "@/http/api-token";
import { inputClass, labelClass } from "@/lib/form-classes";
import { ApiToken, CreatedApiToken } from "@/types/api-token";
import { useFormatter, useTranslations } from "next-intl";
import { FormEvent, useRef, useState } from "react";
import useSWR from "swr";

const ApiTokensPage = () => {
  const t = useTranslations("Account");
  const { user, getToken } = useAuth();
  const { toast } = useToast();
  const formatter = useFormatter();
  const formatDate = (value: string | null) =>
    value ? formatter.dateTime(new Date(value), { dateStyle: "medium" }) : "—";

  const [name, setName] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("365");
  const [isBusy, setBusy] = useState(false);
  const [createdToken, setCreatedToken] = useState<CreatedApiToken | null>(null);
  const [isCopied, setCopied] = useState(false);

  const accessToken = getToken();
  // The pressed button leaves with its token: focus goes back to the top of the page.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const showError = (error: unknown, fallback: string) =>
    toast({ title: t("common.error"), description: error instanceof Error ? error.message : fallback, variant: "error" });

  const { data: tokens, error, mutate } = useSWR(accessToken ? (["api-tokens", accessToken] as const) : null, ([, token]) =>
    getApiTokens(token)
  );

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      setCreatedToken(
        await createApiToken({ name: name.trim(), expiresInDays: Number(expiresInDays) || undefined }, accessToken ?? "")
      );
      setCopied(false);
      setName("");
      await mutate();
    } catch (error) {
      showError(error, t("apiTokens.createError"));
    } finally {
      setBusy(false);
    }
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  };

  const revoke = async (id: ApiToken["id"]) => {
    setBusy(true);
    try {
      await revokeApiToken(id, accessToken ?? "");
      toast({ title: t("apiTokens.revoked"), variant: "success" });
      await mutate();
      titleRef.current?.focus();
    } catch (error) {
      showError(error, t("apiTokens.revokeError"));
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return <div className="text-ink-muted">{t("common.loading")}</div>;
  }

  const listStatus = () => {
    if (tokens) return tokens.length === 0 ? t("apiTokens.empty") : null;
    return error ? t("apiTokens.loadError") : t("common.loading");
  };
  const status = listStatus();

  return (
    <DashboardLayout>
      <div>
        <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight outline-none">{t("apiTokens.title")}</h1>
        <p className="text-ink-muted max-sm:mt-2">{t("apiTokens.subtitle")}</p>
      </div>

      <div className={settingsCardClass}>
        <SettingsRow title={t("apiTokens.newToken")}>
          <form onSubmit={create} className="flex flex-wrap items-end gap-3">
            <label className="min-w-48 flex-1">
              <span className={labelClass}>{t("apiTokens.nameLabel")}</span>
              <input
                value={name}
                maxLength={100}
                placeholder={t("apiTokens.namePlaceholder")}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="w-32">
              <span className={labelClass}>{t("apiTokens.expiryLabel")}</span>
              <input
                type="number"
                min={1}
                max={3650}
                value={expiresInDays}
                onChange={(event) => setExpiresInDays(event.target.value)}
                className={inputClass}
              />
            </label>
            <BlockButton type="submit" disabled={isBusy || !name.trim()}>
              {t("apiTokens.create")}
            </BlockButton>
          </form>

          {createdToken && (
            <div className="space-y-2 rounded-md border border-line bg-panel p-3">
              <p className="text-sm font-bold">{t("apiTokens.copyWarning")}</p>
              <code className="block text-sm break-all">{createdToken.token}</code>
              <BlockButton variant="stone" size="sm" onClick={() => void copy(createdToken.token)}>
                {isCopied ? t("apiTokens.copied") : t("apiTokens.copy")}
              </BlockButton>
            </div>
          )}
        </SettingsRow>

        <SettingsRow title={t("apiTokens.yourTokens")}>
          {status ? (
            <p className="text-sm text-ink-muted">{status}</p>
          ) : (
            <ul className="divide-y divide-line">
              {tokens?.map((token) => (
                <li key={token.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-bold break-words">{token.name}</p>
                    <p className="text-xs text-ink-muted">
                      {t("apiTokens.meta", {
                        created: formatDate(token.createdAt),
                        lastUsed: token.lastUsedAt ? formatDate(token.lastUsedAt) : t("apiTokens.neverUsed"),
                        expires: formatDate(token.expiresAt),
                      })}
                    </p>
                  </div>
                  <HoldButton
                    size="sm"
                    disabled={isBusy}
                    aria-label={`${t("apiTokens.revoke")} ${token.name}`}
                    confirmMessage={t("apiTokens.revokeConfirm", { name: token.name })}
                    onConfirm={() => void revoke(token.id)}
                  >
                    {t("apiTokens.holdToRevoke")}
                  </HoldButton>
                </li>
              ))}
            </ul>
          )}
        </SettingsRow>
      </div>
    </DashboardLayout>
  );
};

export default ApiTokensPage;
