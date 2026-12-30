"use client";

import { useFavoriteToggle } from "@/components/serveur/card/use-favorite-toggle";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Image from "next/image";

export function FavoriteHeart({ serverId, className }: Readonly<{ serverId: number; className?: string }>) {
  const t = useTranslations("Servers.card.favorite");
  const { active, toggle } = useFavoriteToggle(serverId);
  const label = active ? t("remove") : t("add");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn("shrink-0 cursor-pointer p-1 transition-transform hover:scale-110", className)}
    >
      <Image src={`/images/icons/heart${active ? "" : "-empty"}.webp`} alt="" width={20} height={20} className="[image-rendering:pixelated]" />
    </button>
  );
}
