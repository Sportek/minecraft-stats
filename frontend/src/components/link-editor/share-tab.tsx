"use client";

import { HandleInput } from "@/components/link-editor/handle-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { PageSettings } from "@/http/link-editor";
import type { OwnedLinkPage } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";

const MAX_HANDLES = 3;

export function ShareTab({
  page,
  onUpdate,
  onDelete,
}: Readonly<{
  page: OwnedLinkPage;
  onUpdate: (settings: PageSettings) => Promise<boolean>;
  onDelete: () => void;
}>) {
  const t = useTranslations("LinkEditor.share");
  const [handle, setHandle] = useState(page.handle);
  const changed = handle !== page.handle;
  const remaining = MAX_HANDLES - 1 - page.previousHandles.length;

  const rename = async (event: React.FormEvent) => {
    event.preventDefault();
    if (changed) await onUpdate({ handle });
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={rename} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
        <Label htmlFor="handle">{t("handle")}</Label>
        <HandleInput id="handle" locale={page.locale} value={handle} current={page.handle} onChange={setHandle} />
        <p className="text-xs text-muted-foreground">{t("renameHint", { count: Math.max(0, remaining) })}</p>
        {page.previousHandles.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("previous", { handles: page.previousHandles.map((name) => `@${name}`).join(", ") })}
          </p>
        )}
        <Button type="submit" variant="outline" className="self-start" disabled={!changed}>
          {t("rename")}
        </Button>
      </form>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="published">{t("published")}</Label>
            <p className="text-xs text-muted-foreground">{t("publishedHint")}</p>
          </div>
          <Switch
            id="published"
            checked={page.publishedAt !== null}
            onCheckedChange={(published) => onUpdate({ published })}
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="listed">{t("listed")}</Label>
            <p className="text-xs text-muted-foreground">{t("listedHint")}</p>
          </div>
          <Switch
            id="listed"
            checked={page.listedInDirectory}
            onCheckedChange={(listedInDirectory) => onUpdate({ listedInDirectory })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-card p-4">
        <p className="text-sm text-muted-foreground">{t("deleteHint")}</p>
        <Button type="button" variant="destructive" className="self-start" onClick={onDelete}>
          {t("delete")}
        </Button>
      </div>
    </div>
  );
}
