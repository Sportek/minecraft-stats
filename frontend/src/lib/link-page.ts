import { IS_STAGING } from "@/lib/brand";
import { localeHome } from "@/lib/locale-home";
import type { LinkItem, LinkPage, LinkServer } from "@/types/link-page";

// `lastStatsAt` only advances when a ping succeeds.
const STALE_AFTER_MS = 30 * 60_000;

export function isOnline(server: LinkServer): boolean {
  return !!server.lastStatsAt && Date.now() - new Date(server.lastStatsAt).getTime() < STALE_AFTER_MS;
}

export function linkPageUrl(page: Pick<LinkPage, "handle" | "locale">): string {
  return `${localeHome(page.locale)}/@${page.handle}`;
}

// The address people copy follows the environment; canonical URLs stay on production.
export function linkPageShareUrl(page: Pick<LinkPage, "handle" | "locale">): string {
  const url = linkPageUrl(page);
  return IS_STAGING ? url.replace("https://", "https://staging.") : url;
}

export function accentStyle(accentColor: string | null): React.CSSProperties | undefined {
  if (!accentColor) return undefined;
  return {
    "--color-accent": accentColor,
    "--color-accent-foreground": readableOn(accentColor),
  } as React.CSSProperties;
}

export function itemName(item: LinkItem): string {
  if (item.label) return item.label;
  if (item.platform) return item.platform.name;
  return item.url.replace(/^(https:\/\/(www\.)?|mailto:)/, "").replace(/\/$/, "");
}

export function officialProfiles(page: LinkPage): string[] {
  const urls = page.blocks
    .filter((block) => block.type === "link" || block.type === "icons" || block.type === "youtube" || block.type === "twitch")
    .flatMap((block) => block.items)
    .filter((item) => item.platform && item.url.startsWith("https:"))
    .map((item) => item.url);
  return [...new Set(urls)];
}

export function readableOn(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return red * 0.299 + green * 0.587 + blue * 0.114 > 140 ? "#09090b" : "#ffffff";
}
