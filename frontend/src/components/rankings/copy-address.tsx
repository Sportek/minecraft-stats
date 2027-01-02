"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { focusClass } from "@/components/header/menu";
import { recordServerEvent } from "@/http/server-event";
import { cn } from "@/lib/utils";

const CONFIRMATION_MS = 1600;

const lineClass = "flex h-[18px] items-center gap-1.5 transition-transform duration-200 motion-reduce:transition-none";

interface CopyAddressProps {
  serverId: number;
  address: string;
  className?: string;
}

export function CopyAddress({ serverId, address, className }: Readonly<CopyAddressProps>) {
  const t = useTranslations("Rankings.row");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () =>
    navigator.clipboard.writeText(address).then(
      () => {
        setCopied(true);
        recordServerEvent(serverId, "copy");
      },
      () => {}
    );

  return (
    <>
    <button
      type="button"
      onClick={copy}
      aria-label={t("copy", { address })}
      className={cn(
        "relative z-10 block h-[18px] max-w-full cursor-pointer justify-self-start overflow-hidden text-[13px] text-ink-muted hover:text-ink",
        focusClass,
        className
      )}
    >
      <span className={cn(lineClass, copied && "-translate-y-full")}>
        <span className="truncate">{address}</span>
        <Copy aria-hidden="true" className="size-3 shrink-0 opacity-70" />
      </span>
      <span aria-hidden="true" className={cn(lineClass, "font-bold text-green-700 dark:text-green-400", copied && "-translate-y-full")}>
        {copied && (
          <>
            <Check aria-hidden="true" className="size-3 shrink-0" />
            {t("copied")}
          </>
        )}
      </span>
    </button>
      <span role="status" className="sr-only">
        {copied && t("copied")}
      </span>
    </>
  );
}
