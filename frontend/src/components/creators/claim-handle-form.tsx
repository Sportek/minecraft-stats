"use client";

import { HandleInput } from "@/components/link-editor/handle-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
    <form onSubmit={claim} className="flex max-w-xl flex-col gap-2">
      <Label htmlFor="wanted-handle">{t("claimLabel")}</Label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <HandleInput id="wanted-handle" locale={locale} value={handle} onChange={setHandle} />
        </div>
        <Button type="submit" variant="accent" className="h-[42px] shrink-0 px-5 font-semibold">
          {t("claim")}
        </Button>
      </div>
    </form>
  );
}
