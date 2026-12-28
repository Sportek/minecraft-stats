"use client";

import DashboardHero from "@/components/account/dashboard-hero";
import DashboardLayout from "@/components/account/dashboard-layout";
import { AdminLoadingState, AdminMessageState } from "@/components/admin/admin-states";
import { PlatformForm } from "@/components/admin/platform-form";
import { PlatformIcon } from "@/components/link-page/platform-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { deleteLinkPlatform, getAdminLinkPlatforms, updateLinkPlatform } from "@/http/link-editor";
import type { LinkPlatformType } from "@/types/link-page";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";

const AdminLinkPlatformsPage = () => {
  const t = useTranslations("Admin");
  const editor = useTranslations("LinkEditor");
  const { user, getToken } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: platforms = [], mutate } = useSWR(isAdmin ? "admin-link-platforms" : null, () =>
    getAdminLinkPlatforms(getToken() ?? ""),
  );
  const { mutate: mutateKey } = useSWRConfig();
  const [editing, setEditing] = useState<LinkPlatformType | "new" | null>(null);

  // The editor and the sidebar share the public list: refresh it along with this one.
  const refresh = () => Promise.all([mutate(), mutateKey("link-platforms")]);

  if (!user) return <AdminLoadingState label={t("states.loading")} />;
  if (!isAdmin) {
    return <AdminMessageState tone="destructive" title={t("states.accessDenied")} description={t("states.adminOnly")} />;
  }

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : t("linkPlatforms.failed"), variant: "error" });
    }
    await refresh();
  };

  const remove = (platform: LinkPlatformType) => {
    if (!window.confirm(t("linkPlatforms.deleteConfirm", { name: platform.name }))) return;
    run(() => deleteLinkPlatform(platform.id, getToken() ?? ""));
  };

  return (
    <DashboardLayout>
      <DashboardHero
        title={t("linkPlatforms.title")}
        subtitle={t("linkPlatforms.subtitle")}
        action={
          <Button variant="accent" onClick={() => setEditing("new")}>
            <Plus className="mr-2 size-4" />
            {t("linkPlatforms.new")}
          </Button>
        }
      />

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {platforms.map((platform) => (
          <li key={platform.id} className="flex items-center gap-3 p-4">
            <PlatformIcon item={{ id: 0, label: null, url: "", platform }} className="size-10" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{platform.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {editor(`groups.${platform.group}`)} · {platform.domains.join(", ") || t("linkPlatforms.anyDomain")}
              </p>
            </div>
            <Switch
              checked={platform.enabled}
              label={t("linkPlatforms.enabledLabel", { name: platform.name })}
              onCheckedChange={(enabled) => run(() => updateLinkPlatform(platform.id, { enabled }, getToken() ?? ""))}
            />
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => setEditing(platform)}
              aria-label={t("linkPlatforms.edit", { name: platform.name })}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 hover:text-destructive"
              onClick={() => remove(platform)}
              aria-label={t("linkPlatforms.delete", { name: platform.name })}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? t("linkPlatforms.new") : t("linkPlatforms.editTitle")}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <PlatformForm
              platform={editing === "new" ? null : editing}
              nextPosition={platforms.length}
              onSaved={() => {
                setEditing(null);
                refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminLinkPlatformsPage;
