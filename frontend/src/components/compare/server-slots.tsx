"use client";

import { slotClass } from "@/components/rankings/slot";
import ServerImage from "@/components/serveur/card/server-image";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRouter } from "@/i18n/navigation";
import { comparePath, MAX_COMPARED } from "@/lib/compare-url";
import { cn } from "@/lib/utils";
import type { Server } from "@/types/server";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import { ServerSearch } from "./server-search";

interface ServerSlotsProps {
  servers: Server[];
  colors: string[];
  focusedId: number | undefined;
  onFocus: (id: number | undefined) => void;
}

/** Legend of the comparison: put a server forward, drop it or add one. */
export function ServerSlots({ servers, colors, focusedId, onFocus }: Readonly<ServerSlotsProps>) {
  const t = useTranslations("Compare.slots");
  const router = useRouter();
  const [isAdding, setAdding] = useState(false);
  const show = (next: { id: number; name: string }[]) => router.push(comparePath(next), { scroll: false });

  return (
    <ul className="flex flex-wrap gap-1 rounded-[7px] bg-navy p-1 sm:w-fit">
      {servers.map((server, index) => (
        <li key={server.id} className="relative min-w-0 max-sm:w-full">
          <button
            type="button"
            aria-pressed={focusedId === server.id}
            onClick={() => onFocus(focusedId === server.id ? undefined : server.id)}
            className={cn(
              slotClass,
              "flex h-full w-full cursor-pointer items-center gap-2 rounded-[3px] py-2.5 pr-10 pl-3 text-sm font-bold aria-pressed:outline-4 aria-pressed:-outline-offset-4 aria-pressed:outline-gold aria-pressed:outline-solid"
            )}
          >
            <span aria-hidden="true" className="size-3 shrink-0" style={{ background: colors[index] }} />
            <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-8 shrink-0 rounded-sm" />
            <span className="truncate">{server.name}</span>
          </button>
          <button
            type="button"
            aria-label={t("remove", { name: server.name })}
            onClick={() => show(servers.filter((other) => other.id !== server.id))}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded p-1.5 text-(--stone-ink) opacity-70 hover:opacity-100 dark:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </li>
      ))}
      {servers.length < MAX_COMPARED && (
        <li className="max-sm:w-full">
          <Popover open={isAdding} onOpenChange={setAdding}>
            <PopoverTrigger
              aria-label={t("add")}
              title={t("add")}
              className={cn(slotClass, "flex h-full min-h-13 w-14 cursor-pointer items-center justify-center rounded-[3px] max-sm:w-full")}
            >
              <Image src="/images/icons/plus.webp" alt="" width={28} height={28} className="[image-rendering:pixelated]" />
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
