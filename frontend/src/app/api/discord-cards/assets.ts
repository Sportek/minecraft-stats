import { promises as fs } from "node:fs";
import path from "node:path";
import { BRAND_LOGO } from "@/lib/brand";

const asDataUri = (type: string, content: Buffer) => `data:${type};base64,${content.toString("base64")}`;

const readPublic = (file: string) => fs.readFile(path.join(process.cwd(), "public", file));

export const loadCardCss = async () => (await readPublic("discord/cards.css")).toString("utf8");

export const loadLogo = async () => asDataUri("image/svg+xml", await readPublic(BRAND_LOGO.slice(1)));

// The renderer only loads `data:` images, so server icons travel inside the HTML.
export async function loadIcon(imageUrl: string | null) {
  const base = process.env.NEXT_PUBLIC_ASSETS_URL || process.env.INTERNAL_API_URL?.replace(/\/api\/v1$/, "");
  if (!imageUrl || !base) return null;

  const response = await fetch(`${base}${imageUrl}.png`, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  if (!response?.ok) return null;

  return asDataUri("image/png", Buffer.from(await response.arrayBuffer()));
}
