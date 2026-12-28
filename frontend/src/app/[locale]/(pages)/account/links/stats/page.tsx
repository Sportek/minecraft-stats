"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { Dashboard } from "@/components/link-stats/dashboard";
import { TrackedLink } from "@/components/link-stats/tracked-link";
import Loader from "@/components/loader";
import { Segmented } from "@/components/stats/segmented";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth";
import { getMyLinkPage, getMyLinkStats } from "@/http/link-editor";
import { Link } from "@/i18n/navigation";
import { linkPageShareUrl } from "@/lib/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

const PERIODS = ["7", "30", "90", "0"] as const;

const LinkStatsPage = () => {
  const t = useTranslations("LinkStats");
  const { user, getToken } = useAuth();
  const [days, setDays] = useState<(typeof PERIODS)[number]>("30");
  const page = useSWR(user ? ["my-link-page", user.id] : null, () => getMyLinkPage(getToken() ?? ""));
  const stats = useSWR(
    user && page.data ? ["my-link-stats", user.id, days] : null,
    () => getMyLinkStats(Number(days), getToken() ?? ""),
    { keepPreviousData: true },
  );

  const content = () => {
    if (page.error || stats.error) {
      return <p className="text-sm text-muted-foreground">{t("unavailable")}</p>;
    }
    if (page.data === null) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">{t("noPage")}</p>
          <Link href="/account/links" className={buttonVariants({ variant: "accent" })}>
            {t("createPage")}
          </Link>
        </div>
      );
    }
    if (!page.data || !stats.data) return <Loader message={t("loading")} />;
    return (
      <>
        <Dashboard stats={stats.data} />
        <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h2 className="mb-3 text-base font-bold">{t("trackedTitle")}</h2>
          <TrackedLink pageUrl={linkPageShareUrl(page.data)} />
        </section>
      </>
    );
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Segmented
          ariaLabel={t("period")}
          value={days}
          onChange={setDays}
          options={PERIODS.map((value) => ({
            value,
            label: value === "0" ? t("all") : t("days", { days: value }),
          }))}
        />
      </div>
      {content()}
    </DashboardLayout>
  );
};

export default LinkStatsPage;
