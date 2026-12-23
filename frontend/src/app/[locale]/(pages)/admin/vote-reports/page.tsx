"use client";

import DashboardHero from "@/components/account/dashboard-hero";
import DashboardLayout from "@/components/account/dashboard-layout";
import {
  AdminLoadingState,
  AdminMessageState,
} from "@/components/admin/admin-states";
import VoteDayRow from "@/components/admin/vote-day-row";
import { useAuth } from "@/contexts/auth";
import { getVoteDays } from "@/http/vote";
import { useTranslations } from "next-intl";
import useSWR from "swr";

const AdminVoteReportsPage = () => {
  const { user, getToken } = useAuth();
  const t = useTranslations("Admin.voteReports");
  const tStates = useTranslations("Admin.states");
  const token = getToken();
  const isAdmin = user?.role === "admin";

  const { data, error, mutate } = useSWR(
    isAdmin && token ? ["admin-vote-days", token] : null,
    ([, accessToken]) => getVoteDays(accessToken),
  );

  if (!user) return <AdminLoadingState label={tStates("loading")} />;
  if (!isAdmin) {
    return (
      <AdminMessageState
        tone="destructive"
        title={tStates("accessDenied")}
        description={tStates("adminOnly")}
      />
    );
  }

  const spikes = data?.filter((day) => day.isSpike).length ?? 0;

  const renderList = () => {
    if (error)
      return (
        <p className="px-6 py-12 text-center text-destructive">
          {t("loadError")}
        </p>
      );
    if (!data) {
      return (
        <p className="px-6 py-12 text-center text-muted-foreground">
          {t("loadingList")}
        </p>
      );
    }
    if (data.length === 0) {
      return (
        <p className="px-6 py-12 text-center text-muted-foreground">
          {t("empty")}
        </p>
      );
    }
    return (
      <ul className="divide-y divide-border">
        {data.map((day) => (
          <VoteDayRow
            key={`${day.serverId}-${day.day}`}
            day={day}
            token={token!}
            onModerated={() => mutate()}
          />
        ))}
      </ul>
    );
  };

  return (
    <DashboardLayout>
      <DashboardHero
        title={t("title")}
        subtitle={t("subtitle")}
        badge={t("badge", { count: spikes })}
      />
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        {renderList()}
      </div>
    </DashboardLayout>
  );
};

export default AdminVoteReportsPage;
