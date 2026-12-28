import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  approveLinkUrl,
  getLinkApprovals,
  revokeLinkApproval,
} from "@/http/admin-link-pages";
import { useFormatter, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import useSWR from "swr";

export function LinkApprovals({ token }: { token: string }) {
  const t = useTranslations("Admin.linkPages.approvals");
  const format = useFormatter();
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  const approvals = useSWR(["admin-link-approvals", token], () =>
    getLinkApprovals(token),
  );

  const run = async (change: () => Promise<void>, done: string) => {
    try {
      await change();
      await approvals.mutate();
      toast({ description: done });
    } catch (error) {
      toast({
        variant: "error",
        description: error instanceof Error ? error.message : t("failed"),
      });
    }
  };

  const approve = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await approveLinkUrl(url, token);
      setUrl("");
    }, t("approved"));
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-base font-bold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <form onSubmit={approve} className="flex flex-wrap gap-2">
        <Input
          type="url"
          required
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          aria-label={t("url")}
          placeholder="https://"
          className="min-w-0 flex-1"
        />
        <Button type="submit">{t("approve")}</Button>
      </form>
      {approvals.error && (
        <p className="text-sm text-muted-foreground">{t("failed")}</p>
      )}
      <ul className="flex flex-col gap-2">
        {approvals.data?.map((approval) => (
          <li
            key={approval.id}
            className="flex items-center justify-between gap-3 rounded-lg bg-secondary p-3 text-sm"
          >
            <div className="min-w-0">
              <p className="break-all font-mono text-xs">{approval.url}</p>
              <p className="text-muted-foreground">
                {approval.approvedBy && `${approval.approvedBy} · `}
                {format.dateTime(new Date(approval.createdAt), {
                  dateStyle: "medium",
                })}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                run(() => revokeLinkApproval(approval.id, token), t("revoked"))
              }
            >
              {t("revoke")}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
