"use client";

import { BlockButton } from "@/components/ui/block-button";
import { inputClass, labelClass } from "@/lib/form-classes";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import {
  getVoteRewards,
  testVoteRewards,
  updateVoteRewards,
  type VoteRewardSettings,
} from "@/http/vote";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

const DEFAULT_VOTIFIER_PORT = 8192;
const ERROR_KEYS = ["unreachable", "blocked_address", "rejected", "invalid_greeting"] as const;

type Status = { lastSentAt: string | null; lastError: string | null } | null | undefined;

const DeliveryLine = ({ status }: { status: Status }) => {
  const t = useTranslations("Servers.voteRewards");
  const format = useFormatter();
  if (!status?.lastSentAt) return null;

  const date = format.dateTime(new Date(status.lastSentAt), {
    dateStyle: "medium",
    timeStyle: "short",
  });
  if (!status.lastError) {
    return <p className="text-xs text-ink-muted">{t("statusOk", { date })}</p>;
  }

  const known = ERROR_KEYS.find((key) => key === status.lastError);
  const error = known
    ? t(`errors.${known}`)
    : t("errors.http", { status: status.lastError.replace("http_", "") });
  return <p className="text-xs text-red-700 dark:text-red-400">{t("statusError", { date, error })}</p>;
};

interface RewardsFormProps {
  serverId: number;
  settings: VoteRewardSettings;
  onChange: (settings: VoteRewardSettings) => void;
}

const RewardsForm = ({ serverId, settings, onChange }: RewardsFormProps) => {
  const t = useTranslations("Servers.voteRewards");
  const { getToken } = useAuth();
  const { toast } = useToast();
  const [webhookUrl, setWebhookUrl] = useState(settings.webhook?.url ?? "");
  const [host, setHost] = useState(settings.votifier?.host ?? "");
  const [port, setPort] = useState(String(settings.votifier?.port ?? DEFAULT_VOTIFIER_PORT));
  const [votifierToken, setVotifierToken] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: (accessToken: string) => Promise<void>) => {
    setBusy(true);
    await action(getToken() ?? "").catch((error: unknown) =>
      toast({
        variant: "error",
        description: error instanceof Error ? error.message : t("failed"),
      })
    );
    setBusy(false);
  };

  const save = (regenerateSecret: boolean) =>
    run(async (accessToken) => {
      const { webhookSecret, ...saved } = await updateVoteRewards(
        serverId,
        {
          webhookUrl: webhookUrl.trim() || null,
          votifierHost: host.trim() || null,
          votifierPort: host.trim() ? Number(port) : null,
          votifierToken: votifierToken.trim() || undefined,
          regenerateSecret,
        },
        accessToken
      );
      if (webhookSecret) setSecret(webhookSecret);
      setVotifierToken("");
      onChange(saved);
      toast({ variant: "success", description: t("saved") });
    });

  const test = () =>
    run(async (accessToken) => onChange(await testVoteRewards(serverId, accessToken)));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        save(false);
      }}
    >
      <div className="flex flex-col gap-2">
        <label className={labelClass} htmlFor="reward-webhook">{t("webhookLabel")}</label>
        <input className={inputClass}
          id="reward-webhook"
          type="url"
          value={webhookUrl}
          onChange={(event) => setWebhookUrl(event.target.value)}
          placeholder="https://"
        />
        <p className="text-xs text-ink-muted">{t("webhookHelp")}</p>
        <DeliveryLine status={settings.webhook} />
        {secret && (
          <div className="rounded-md border border-line bg-panel p-3">
            <p className="text-sm font-semibold">{t("secretTitle")}</p>
            <code className="block break-all text-sm">{secret}</code>
            <p className="text-xs text-ink-muted">{t("secretOnce")}</p>
          </div>
        )}
        {settings.webhook && (
          <BlockButton
            variant="stone"
            size="sm"
            className="self-start"
            disabled={busy}
            onClick={() => save(true)}
          >
            {t("regenerate")}
          </BlockButton>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="reward-host">{t("votifierHost")}</label>
          <input className={inputClass} id="reward-host" value={host} onChange={(event) => setHost(event.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="reward-port">{t("votifierPort")}</label>
          <input className={inputClass}
            id="reward-port"
            type="number"
            min={1}
            max={65535}
            value={port}
            onChange={(event) => setPort(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <label className={labelClass} htmlFor="reward-token">{t("votifierToken")}</label>
          <input className={inputClass}
            id="reward-token"
            type="password"
            autoComplete="off"
            value={votifierToken}
            onChange={(event) => setVotifierToken(event.target.value)}
            placeholder={settings.votifier ? t("tokenKept") : undefined}
          />
          <DeliveryLine status={settings.votifier} />
        </div>
      </div>

      <p className="text-sm text-ink-muted">{t("warning")}</p>

      <div className="flex flex-wrap gap-2">
        <BlockButton type="submit" size="sm" disabled={busy}>
          {t("save")}
        </BlockButton>
        {(settings.webhook || settings.votifier) && (
          <BlockButton variant="stone" size="sm" disabled={busy} onClick={test}>
            {t("test")}
          </BlockButton>
        )}
      </div>
    </form>
  );
};

const VoteRewards = ({ serverId }: { serverId: number }) => {
  const t = useTranslations("Servers.voteRewards");
  const { getToken } = useAuth();
  const token = getToken();

  const { data, error, mutate } = useSWR(
    token ? ["vote-rewards", serverId, token] : null,
    () => getVoteRewards(serverId, token!),
    { revalidateOnFocus: false }
  );

  if (error) return <p className="text-sm text-red-700 dark:text-red-400">{t("loadError")}</p>;
  if (!data) return <p className="text-sm text-ink-muted">{t("loading")}</p>;
  return (
    <>
      <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      <RewardsForm serverId={serverId} settings={data} onChange={(settings) => mutate(settings, { revalidate: false })} />
    </>
  );
};

export default VoteRewards;
