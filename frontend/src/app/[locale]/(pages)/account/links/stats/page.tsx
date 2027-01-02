"use client";

import { cn } from "@/lib/utils";
import { groupClass, ruleClass } from "@/components/serveur/page/panel";
import DashboardLayout from "@/components/account/dashboard-layout";
import { Dashboard } from "@/components/link-stats/dashboard";
import { TrackedLink } from "@/components/link-stats/tracked-link";
import Loader from "@/components/loader";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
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
      return <p className="text-sm text-ink-muted">{t("unavailable")}</p>;
    }
    if (page.data === null) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-ink-muted">{t("noPage")}</p>
          <BlockButton asChild size="sm">
            <Link href="/account/links">{t("createPage")}</Link>
          </BlockButton>
        </div>
      );
    }
    if (!page.data || !stats.data) return <Loader message={t("loading")} />;
    return (
      <>
        <Dashboard page={page.data} stats={stats.data} />
        <section className={cn(groupClass, ruleClass, "sm:p-4")}>
          <h2 className="mb-3 text-base font-bold">{t("trackedTitle")}</h2>
          <TrackedLink pageUrl={linkPageShareUrl(page.data)} />
        </section>
      </>
    );
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-5 sm:gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <BlockButtonGroup aria-label={t("period")}>
          {PERIODS.map((value) => (
            <BlockButton key={value} size="sm" variant="stone" aria-pressed={days === value} onClick={() => setDays(value)}>
              {value === "0" ? t("all") : t("days", { days: value })}
            </BlockButton>
          ))}
        </BlockButtonGroup>
      </div>
      {content()}
    </DashboardLayout>
  );
};

export default LinkStatsPage;
