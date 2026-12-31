"use client";

import { HandleInput } from "@/components/link-editor/handle-input";
import { BlockButton } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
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
      <form onSubmit={rename} className="flex flex-col gap-2 rounded-lg border border-line bg-tile p-4">
        <label className="text-sm font-bold" htmlFor="handle">{t("handle")}</label>
        <HandleInput id="handle" locale={page.locale} value={handle} current={page.handle} onChange={setHandle} />
        <p className="text-xs text-ink-muted">{t("renameHint", { count: Math.max(0, remaining) })}</p>
        {page.previousHandles.length > 0 && (
          <p className="text-xs text-ink-muted">
            {t("previous", { handles: page.previousHandles.map((name) => `@${name}`).join(", ") })}
          </p>
        )}
        <BlockButton type="submit" size="sm" variant="stone" className="self-start" disabled={!changed}>
          {t("rename")}
        </BlockButton>
      </form>

      <div className="flex flex-col gap-4 rounded-lg border border-line bg-tile p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <label className="text-sm font-bold" htmlFor="published">{t("published")}</label>
            <p className="text-xs text-ink-muted">{t(page.publishedAt ? "visibleHint" : "publishedHint")}</p>
          </div>
          <Switch
            id="published"
            checked={page.publishedAt !== null}
            onCheckedChange={(published) => onUpdate({ published })}
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <label className="text-sm font-bold" htmlFor="listed">{t("listed")}</label>
            <p className="text-xs text-ink-muted">{t("listedHint")}</p>
          </div>
          <Switch
            id="listed"
            checked={page.listedInDirectory}
            onCheckedChange={(listedInDirectory) => onUpdate({ listedInDirectory })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-red-600/40 bg-tile p-4">
        <p className="text-sm text-ink-muted">{t("deleteHint")}</p>
        <HoldButton size="sm" className="self-start" confirmMessage={t("deleteConfirm")} onConfirm={onDelete}>
          {t("holdToDelete")}
        </HoldButton>
      </div>
    </div>
  );
}
