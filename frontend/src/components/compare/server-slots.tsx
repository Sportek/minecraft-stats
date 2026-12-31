"use client";

import { slotClass } from "@/components/rankings/slot";
import ServerImage from "@/components/serveur/card/server-image";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRouter } from "@/i18n/navigation";
import { comparePath, MAX_COMPARED } from "@/lib/compare-url";
import { cn } from "@/lib/utils";
import type { Server } from "@/types/server";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { CSSProperties, useState } from "react";
import { ServerSearch } from "./server-search";

interface ServerSlotsProps {
  servers: Server[];
  colors: string[];
  focusedId: number | undefined;
  now: number | null;
  onFocus: (id: number | undefined) => void;
}

/** Legend of the comparison: put a server forward, drop it or add one. */
export function ServerSlots({ servers, colors, focusedId, onFocus, now }: Readonly<ServerSlotsProps>) {
  const t = useTranslations("Compare.slots");
  const router = useRouter();
  const format = useFormatter();
  const [isAdding, setAdding] = useState(false);
  const show = (next: { id: number; name: string }[]) => router.push(comparePath(next), { scroll: false });

  return (
    <ul
      className="grid grid-cols-2 gap-1 rounded-[7px] bg-navy p-1 sm:grid-cols-[repeat(var(--slots),minmax(0,1fr))]"
      style={{ "--slots": Math.min(servers.length + 1, MAX_COMPARED) } as CSSProperties}
    >
      {servers.map((server, index) => (
        <li key={server.id} className="relative min-w-0">
          <button
            type="button"
            aria-pressed={focusedId === server.id}
            onClick={() => onFocus(focusedId === server.id ? undefined : server.id)}
            className={cn(
              slotClass,
              "flex h-full w-full cursor-pointer items-center gap-2 rounded-[3px] py-3 pr-8 pl-2 text-left text-sm font-bold aria-pressed:outline-4 aria-pressed:-outline-offset-4 aria-pressed:outline-gold aria-pressed:outline-solid"
            )}
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 rounded-t-[3px]" style={{ background: colors[index] }} />
            <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-8 shrink-0 rounded-sm" />
            <span className="min-w-0">
              <span className="block truncate">{server.name}</span>
              <span className="block truncate text-xs font-medium opacity-70">
                {now === null || isRecentlyPinged(server.lastStatsAt, now)
                  ? t("players", { count: format.number(server.lastPlayerCount ?? 0) })
                  : t("offline")}
              </span>
            </span>
          </button>
          <button
            type="button"
            aria-label={t("remove", { name: server.name })}
            onClick={() => show(servers.filter((other) => other.id !== server.id))}
            className="absolute top-1/2 right-0.5 -translate-y-1/2 cursor-pointer rounded p-1.5 text-(--stone-ink) opacity-70 hover:opacity-100 dark:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </li>
      ))}
      {servers.length < MAX_COMPARED && (
        <li className={cn("min-w-0", servers.length % 2 === 0 && "max-sm:col-span-2")}>
          <Popover open={isAdding} onOpenChange={setAdding}>
            <PopoverTrigger
              title={t("add")}
              className={cn(slotClass, "flex h-full min-h-15 w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] text-sm font-bold")}
            >
              <Image src="/images/icons/plus.webp" alt="" width={28} height={28} className="[image-rendering:pixelated]" />
              {t("addShort")}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 border-none bg-transparent p-0 shadow-lg">
              <ServerSearch
                label={t("add")}
                autoFocus
                excludedIds={servers.map((server) => server.id)}
                onPick={(picked) => {
                  setAdding(false);
                  show([...servers, picked]);
                }}
              />
            </PopoverContent>
          </Popover>
        </li>
      )}
    </ul>
  );
}
