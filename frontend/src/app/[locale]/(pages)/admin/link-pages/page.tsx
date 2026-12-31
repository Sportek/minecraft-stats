"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminLoadingState, AdminMessageState } from "@/components/admin/admin-states";
import { FeaturedLinkPages } from "@/components/admin/featured-link-pages";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { getReportedLinkPages, moderateLinkPage } from "@/http/admin-link-pages";
import { Link } from "@/i18n/navigation";
import { isModerator } from "@/lib/roles";
import type { ReportedLinkPage } from "@/types/link-page";
import { useFormatter, useTranslations } from "next-intl";
import useSWR from "swr";

const AdminLinkPagesPage = () => {
  const t = useTranslations("Admin.linkPages");
  const common = useTranslations("Common");
  const format = useFormatter();
  const { toast } = useToast();
  const { user, getToken } = useAuth();
  const queue = useSWR(isModerator(user) ? "admin-link-pages" : null, () =>
    getReportedLinkPages(getToken() ?? ""),
  );

  if (!user) return <AdminLoadingState label={t("loading")} />;
  if (!isModerator(user)) {
    return (
      <AdminMessageState tone="destructive" title={t("accessDenied")} description={t("moderatorOnly")} />
    );
  }

  const act = async (page: ReportedLinkPage, action: "suspend" | "restore" | "dismiss") => {
    try {
      await moderateLinkPage(page.id, action, getToken() ?? "");
      await queue.mutate();
      toast({ description: t(`done.${action}`) });
    } catch (error) {
      toast({ variant: "error", description: error instanceof Error ? error.message : t("failed") });
    }
  };

  return (
    <DashboardLayout>
      <AdminPageHeader title={t("title")} description={t("subtitle")} />
      {user.role === "admin" && <FeaturedLinkPages token={getToken() ?? ""} />}
      {queue.error && <p className="text-sm text-muted-foreground">{t("failed")}</p>}
      {queue.data?.length === 0 && <p className="text-sm text-muted-foreground">{t("empty")}</p>}
      {queue.data?.map((page) => (
        <article key={page.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">{page.displayName}</h2>
              <p className="text-sm text-muted-foreground">
                @{page.handle} · {page.owner.username}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {page.suspendedAt ? (
                <BlockButton variant="stone" size="sm" onClick={() => act(page, "restore")}>
                  {t("restore")}
                </BlockButton>
              ) : (
                <>
                  <BlockButton variant="stone" size="sm" asChild>
                    <Link href={`/@${page.handle}`} target="_blank">
                      {t("view")}
                    </Link>
                  </BlockButton>
                  <HoldButton size="sm" confirmMessage={common("confirmAction")} onConfirm={() => act(page, "suspend")}>
                    {t("suspend")}
                  </HoldButton>
                </>
              )}
              {page.reports.length > 0 && (
                <BlockButton variant="stone" size="sm" onClick={() => act(page, "dismiss")}>
                  {t("dismiss")}
                </BlockButton>
              )}
            </div>
          </div>

          {page.suspendedAt && <p className="text-sm font-semibold text-destructive">{t("suspended")}</p>}

          <ul className="flex flex-col gap-2">
            {page.reports.map((report) => (
              <li key={report.id} className="rounded-lg bg-secondary p-3 text-sm">
                <span className="font-semibold">{t(`reasons.${report.reason}`)}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {format.dateTime(new Date(report.createdAt), { dateStyle: "medium", timeStyle: "short" })}
                </span>
                {report.details && <p className="mt-1 whitespace-pre-line break-all">{report.details}</p>}
              </li>
            ))}
          </ul>

          {page.links.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer">{t("links", { count: page.links.length })}</summary>
              <ul className="mt-2 flex flex-col gap-1 break-all font-mono text-xs text-muted-foreground">
                {page.links.map((url, index) => (
                  <li key={index}>{url}</li>
                ))}
              </ul>
            </details>
          )}
        </article>
      ))}
    </DashboardLayout>
  );
};

export default AdminLinkPagesPage;
