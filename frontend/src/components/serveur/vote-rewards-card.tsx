"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import {
  getVoteRewards,
  testVoteRewards,
  updateVoteRewards,
  type VoteRewardSettings,
} from "@/http/vote";
import { Gift } from "lucide-react";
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
    return <p className="text-xs text-muted-foreground">{t("statusOk", { date })}</p>;
  }

  const known = ERROR_KEYS.find((key) => key === status.lastError);
  const error = known
    ? t(`errors.${known}`)
    : t("errors.http", { status: status.lastError.replace("http_", "") });
  return <p className="text-xs text-destructive">{t("statusError", { date, error })}</p>;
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
        <Label htmlFor="reward-webhook">{t("webhookLabel")}</Label>
        <Input
          id="reward-webhook"
          type="url"
          value={webhookUrl}
          onChange={(event) => setWebhookUrl(event.target.value)}
          placeholder="https://"
        />
        <p className="text-xs text-muted-foreground">{t("webhookHelp")}</p>
        <DeliveryLine status={settings.webhook} />
        {secret && (
          <div className="rounded-md border border-accent/30 bg-accent/10 p-3">
            <p className="text-sm font-semibold">{t("secretTitle")}</p>
            <code className="block break-all text-sm">{secret}</code>
            <p className="text-xs text-muted-foreground">{t("secretOnce")}</p>
          </div>
        )}
        {settings.webhook && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            disabled={busy}
            onClick={() => save(true)}
          >
            {t("regenerate")}
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="reward-host">{t("votifierHost")}</Label>
          <Input id="reward-host" value={host} onChange={(event) => setHost(event.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="reward-port">{t("votifierPort")}</Label>
          <Input
            id="reward-port"
            type="number"
            min={1}
            max={65535}
            value={port}
            onChange={(event) => setPort(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="reward-token">{t("votifierToken")}</Label>
          <Input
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

      <p className="text-sm text-muted-foreground">{t("warning")}</p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="accent" disabled={busy}>
          {t("save")}
        </Button>
        {(settings.webhook || settings.votifier) && (
          <Button type="button" variant="secondary" disabled={busy} onClick={test}>
            {t("test")}
          </Button>
        )}
      </div>
    </form>
  );
};

const VoteRewardsCard = ({ serverId }: { serverId: number }) => {
  const t = useTranslations("Servers.voteRewards");
  const { getToken } = useAuth();
  const token = getToken();

  const { data, error, mutate } = useSWR(
    token ? ["vote-rewards", serverId, token] : null,
    () => getVoteRewards(serverId, token!),
    { revalidateOnFocus: false }
  );

  const renderContent = () => {
    if (error) return <p className="text-sm text-destructive">{t("loadError")}</p>;
    if (!data) return <p className="text-sm text-muted-foreground">{t("loading")}</p>;
    return (
      <RewardsForm
        serverId={serverId}
        settings={data}
        onChange={(settings) => mutate(settings, { revalidate: false })}
      />
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs">
      <div className="flex items-center gap-3 border-b border-border px-6 py-4">
        <Gift className="h-5 w-5 shrink-0 text-foreground" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
      </div>
      <div className="px-6 py-5">{renderContent()}</div>
    </section>
  );
};

export default VoteRewardsCard;
