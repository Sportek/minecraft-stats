"use client";

import type { ServerRow } from "@/components/rankings/server-row";
import ServerImage from "@/components/serveur/card/server-image";
import { Link } from "@/i18n/navigation";
import { slotClass } from "@/components/rankings/slot";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

const buttonClass = cn(slotClass, "relative flex h-13 w-full items-center justify-center sm:size-14");

/** The busiest servers as hotbar slots, the last one adds a server. Phones keep four. */
export function InventoryBar({ servers }: Readonly<{ servers: ServerRow[] }>) {
  const t = useTranslations("Home.hero");
  const format = useFormatter();
  const [active, setActive] = useState(0);
  const shown = servers[active] ?? servers[0];

  return (
    <div className="mt-7 sm:mt-5">
      <p className="mb-1.5 truncate text-sm" aria-live="polite">
        <b>{shown.name}</b>{" "}
        {shown.players !== null && <span className="text-ink-muted">{t("players", { count: format.number(shown.players) })}</span>}
      </p>
      <ul className="flex gap-1 rounded-[7px] bg-navy p-1 sm:w-fit">
        {servers.map((server, index) => (
          <li key={server.id} className={cn("min-w-0 flex-1 sm:flex-none", index >= 4 && "max-sm:hidden")}>
            <Link
              href={serverPath(server.id, server.name)}
              prefetch={false}
              aria-label={server.name}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className={cn(buttonClass, index === active && "outline-4 -outline-offset-4 outline-gold outline-solid")}
            >
              <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-9 rounded-sm sm:size-10" />
              {server.players !== null && (
                <span aria-hidden="true" className="absolute right-0 bottom-0 bg-navy/85 px-0.5 text-[10px] font-bold text-white">
                  {format.number(server.players, { notation: "compact" })}
                </span>
              )}
            </Link>
          </li>
        ))}
        <li className="min-w-0 flex-1 sm:flex-none">
          <Link href="/account/add-server" aria-label={t("addServer")} title={t("addServer")} className={buttonClass}>
            <Image src="/images/icons/plus.webp" alt="" width={32} height={32} className="[image-rendering:pixelated]" />
          </Link>
        </li>
      </ul>
    </div>
  );
}
