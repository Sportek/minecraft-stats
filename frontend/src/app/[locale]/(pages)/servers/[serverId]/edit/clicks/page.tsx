"use client";

import { settingsCardClass } from "@/components/account/settings-row";
import Loader from "@/components/loader";
import { ClicksDashboard } from "@/components/server-clicks/clicks-dashboard";
import { ManagedServerShell } from "@/components/server-manage/managed-server-shell";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { useAuth } from "@/contexts/auth";
import { getServerEventStats } from "@/http/server-event";
import { Link } from "@/i18n/navigation";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";

const PERIODS = [7, 30, 90, 0];

const canRead = (server: Server, isAdmin: boolean) => isAdmin || server.ownerVerifiedAt !== null;

const ServerClicksPage = () => {
  const t = useTranslations("ServerClicks");
  const serverId = Number(useParams().serverId);
  const [days, setDays] = useState(30);

  const periods = (
    <BlockButtonGroup aria-label={t("period")} className="max-sm:[&>button]:flex-1">
      {PERIODS.map((value) => (
        <BlockButton key={value} size="sm" variant="stone" aria-pressed={days === value} onClick={() => setDays(value)}>
          {value === 0 ? t("all") : t("days", { days: value })}
        </BlockButton>
      ))}
    </BlockButtonGroup>
  );

  return (
    <ManagedServerShell
      serverId={serverId}
      tab="clicks"
      actions={({ data: { server }, isAdmin }) => canRead(server, isAdmin) && periods}
    >
      {({ data: { server }, isAdmin }) =>
        canRead(server, isAdmin) ? <Clicks server={server} days={days} /> : <Locked serverId={server.id} />
      }
    </ManagedServerShell>
  );
};

function Clicks({ server, days }: Readonly<{ server: Server; days: number }>) {
  const t = useTranslations("ServerClicks");
  const { getToken } = useAuth();
  const { data, error } = useSWR(
    ["server-clicks", server.id, days],
    async () => ({ days, stats: await getServerEventStats(server.id, days, getToken() ?? "") }),
    { keepPreviousData: true },
  );

  if (error) return <p className="text-sm text-ink-muted">{t("unavailable")}</p>;
  if (!data) return <Loader message={t("loading")} />;
  return (
    <ClicksDashboard
      stats={data.stats}
      days={data.days}
      websiteHref={server.website || data.stats.totals.website ? null : `/servers/${server.id}/edit#website`}
    />
  );
}

function Locked({ serverId }: Readonly<{ serverId: number }>) {
  const t = useTranslations("ServerClicks.locked");

  return (
    <section className={settingsCardClass}>
      <div className="flex flex-col items-start gap-3 sm:p-5">
        <h2 className="text-base font-bold">{t("title")}</h2>
        <p className="text-sm text-ink-muted">{t("description")}</p>
        <BlockButton asChild size="sm">
          <Link href={`/servers/${serverId}/edit`}>{t("verify")}</Link>
        </BlockButton>
      </div>
    </section>
  );
}

export default ServerClicksPage;
