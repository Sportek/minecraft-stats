"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useRouter } from "@/i18n/navigation";
import { comparePath } from "@/lib/compare-url";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PickedServer, ServerSearch } from "./server-search";

/** Two search fields leading to the comparison page. */
export function ComparePicker() {
  const t = useTranslations("Compare.picker");
  const router = useRouter();
  const [first, setFirst] = useState<PickedServer>();
  const [second, setSecond] = useState<PickedServer>();

  return (
    <div className="grid items-start gap-2 md:grid-cols-[1fr_auto_1fr_auto]">
      <ServerSearch label={t("first")} picked={first?.name} onPick={setFirst} excludedIds={second ? [second.id] : []} />
      <span aria-hidden="true" className="self-center justify-self-center font-extrabold text-ink-muted md:h-11.5 md:leading-11.5">
        VS
      </span>
      <ServerSearch label={t("second")} picked={second?.name} onPick={setSecond} excludedIds={first ? [first.id] : []} />
      <BlockButton
        size="sm"
        disabled={!first || !second}
        onClick={() => first && second && router.push(comparePath([first, second]))}
        className="max-md:w-full"
      >
        {t("submit")}
      </BlockButton>
    </div>
  );
}
