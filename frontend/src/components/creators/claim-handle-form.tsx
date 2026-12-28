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
      <HandleInput id="wanted-handle" locale={locale} value={handle} onChange={setHandle} />
      <Button type="submit" variant="accent" className="self-start">
        {t("claim")}
      </Button>
    </form>
  );
}
