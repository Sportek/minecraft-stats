"use client";

import { inputClass } from "@/lib/form-classes";
import { HandleInput } from "@/components/link-editor/handle-input";
import { BlockButton } from "@/components/ui/block-button";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { createMyLinkPage } from "@/http/link-editor";
import { WANTED_HANDLE_KEY } from "@/lib/wanted-handle";
import type { OwnedLinkPage } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

export function CreatePageForm({ onCreated }: Readonly<{ onCreated: (page: OwnedLinkPage) => void }>) {
  const t = useTranslations("LinkEditor.create");
  const locale = useLocale();
  const { user, getToken } = useAuth();
  const [handle, setHandle] = useState(() => localStorage.getItem(WANTED_HANDLE_KEY) ?? "");
  const [displayName, setDisplayName] = useState(user?.username ?? "");
  const [isCreating, setIsCreating] = useState(false);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    try {
      const page = await createMyLinkPage({ handle, displayName, locale }, getToken() ?? "");
      localStorage.removeItem(WANTED_HANDLE_KEY);
      onCreated(page);
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : t("failed"), variant: "error" });
      setIsCreating(false);
    }
  };

  return (
    <form onSubmit={create} className="flex max-w-xl flex-col gap-4 rounded-lg border border-line bg-tile p-6">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold" htmlFor="new-handle">{t("handle")}</label>
        <HandleInput id="new-handle" locale={locale} value={handle} onChange={setHandle} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold" htmlFor="new-name">{t("displayName")}</label>
        <input className={inputClass} id="new-name" value={displayName} maxLength={60} onChange={(e) => setDisplayName(e.target.value)} />
      </div>
      <BlockButton
        type="submit"
        
        className="self-start"
        disabled={isCreating || handle.length < 3 || !displayName.trim()}
      >
        {t("submit")}
      </BlockButton>
    </form>
  );
}
