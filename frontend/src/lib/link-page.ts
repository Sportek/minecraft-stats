import { IS_STAGING } from "@/lib/brand";
import { localeHome } from "@/lib/locale-home";
import { isRecentlyPinged } from "@/utils/server-freshness";
import type { LinkItem, LinkPage, LinkServer } from "@/types/link-page";

export function isOnline(server: LinkServer): boolean {
  return isRecentlyPinged(server.lastStatsAt, Date.now());
}

export function linkPageUrl(page: Pick<LinkPage, "handle" | "locale">): string {
  return `${localeHome(page.locale)}/@${page.handle}`;
}

// The address people copy follows the environment; canonical URLs stay on production.
export function linkPageShareUrl(page: Pick<LinkPage, "handle" | "locale">): string {
  const url = linkPageUrl(page);
  return IS_STAGING ? url.replace("https://", "https://staging.") : url;
}

export const EXTERNAL_REL = "nofollow ugc noopener";

export function accentStyle(accentColor: string | null): React.CSSProperties | undefined {
  if (!accentColor) return undefined;
  const { face, text } = keyColors(accentColor);
  return {
    "--color-accent": face,
    "--color-accent-foreground": text,
  } as React.CSSProperties;
}

const luminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

const darken = (hex: string) =>
  `#${[1, 3, 5]
    .map((start) => Math.round(Number.parseInt(hex.slice(start, start + 2), 16) * 0.94))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;

/** A colour and its text, readable at 4.5:1: brand colours stay white on a slightly darker face. */
export function keyColors(hex: string): { face: string; text: string } {
  if (contrastWithWhite(hex) < 3.2) return { face: hex, text: "#09090b" };
  let face = hex;
  while (contrastWithWhite(face) < 4.5) face = darken(face);
  return { face, text: "#ffffff" };
}

/** Paints a `BlockButton` with any colour: a platform's or the one the creator picked. */
function paint(face: string, text: string): React.CSSProperties {
  return {
    "--face": face,
    "--highlight": `color-mix(in srgb, ${face}, white 35%)`,
    "--shade": `color-mix(in srgb, ${face}, black 35%)`,
    "--text": text,
  } as React.CSSProperties;
}

export function blockColors(hex: string): React.CSSProperties {
  const { face, text } = keyColors(hex);
  return paint(face, text);
}

export const accentColors = () => paint("var(--color-accent)", "var(--color-accent-foreground)");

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
