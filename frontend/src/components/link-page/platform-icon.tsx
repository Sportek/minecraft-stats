import { resolveAssetUrl } from "@/lib/domain";
import { readableOn } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkItem } from "@/types/link-page";
import { Link2, Mail, ShoppingBag } from "lucide-react";
import Image from "next/image";
import {
  siDiscord,
  siGithub,
  siInstagram,
  siKick,
  siTiktok,
  siTwitch,
  siX,
  siYoutube,
} from "simple-icons";

// Built-in icons for the seeded link types, until an admin uploads one.
export const BRAND_ICONS: Record<string, { path: string }> = {
  discord: siDiscord,
  github: siGithub,
  instagram: siInstagram,
  kick: siKick,
  tiktok: siTiktok,
  twitch: siTwitch,
  x: siX,
  youtube: siYoutube,
};

type IconItem = Partial<LinkItem> & Pick<LinkItem, "url" | "platform">;

export function PlatformGlyph({ item, className = "size-1/2" }: Readonly<{ item: IconItem; className?: string }>) {
  const brand = BRAND_ICONS[item.platform?.name.toLowerCase() ?? ""];
  const iconUrl = item.platform?.iconUrl;
  if (iconUrl) {
    return <Image src={resolveAssetUrl(iconUrl)} alt="" width={20} height={20} className={cn(className, "object-contain")} />;
  }
  if (brand) {
    return (
      <svg viewBox="0 0 24 24" className={cn(className, "fill-current")} aria-hidden="true">
        <path d={brand.path} />
      </svg>
    );
  }
  if (item.url.startsWith("mailto:")) return <Mail className={className} aria-hidden="true" />;
  if (item.platform?.name === "Shop") return <ShoppingBag className={className} aria-hidden="true" />;
  return <Link2 className={className} aria-hidden="true" />;
}

export function PlatformIcon({ item, className }: Readonly<{ item: IconItem; className?: string }>) {
  const color = item.platform?.color;
  const iconUrl = item.platform?.iconUrl;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg",
        !color && "bg-secondary text-secondary-foreground",
        className,
      )}
      style={color ? { backgroundColor: color, color: readableOn(color) } : undefined}
    >
      {iconUrl ? (
        <Image src={resolveAssetUrl(iconUrl)} alt="" fill sizes="48px" className="object-contain p-2" />
      ) : (
        <PlatformGlyph item={item} />
      )}
    </span>
  );
}
