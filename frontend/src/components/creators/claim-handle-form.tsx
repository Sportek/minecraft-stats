"use client";

import { HandleInput } from "@/components/link-editor/handle-input";
import { BlockButton } from "@/components/ui/block-button";
import { useRouter } from "@/i18n/navigation";
import { WANTED_HANDLE_KEY } from "@/lib/wanted-handle";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

export function ClaimHandleForm() {
  const t = useTranslations("Creators.links");
  const locale = useLocale();
  const router = useRouter();
  const [handle, setHandle] = useState("");

  const claim = (event: React.FormEvent) => {
    event.preventDefault();
    localStorage.setItem(WANTED_HANDLE_KEY, handle);
    router.push("/account/links");
  };

  return (
    <form onSubmit={claim} className="flex w-full max-w-xl flex-col gap-2 text-left">
      <label htmlFor="wanted-handle" className="sr-only">
        {t("claimLabel")}
      </label>
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:gap-2">
        <div className="min-w-0 flex-1">
          <HandleInput id="wanted-handle" locale={locale} value={handle} onChange={setHandle} />
        </div>
        <BlockButton type="submit" className="shrink-0">
          {t("claim")}
        </BlockButton>
      </div>
      <p className="text-xs text-ink-muted">{t("claimHint")}</p>
    </form>
  );
}
