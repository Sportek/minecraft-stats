import { promises as fs } from "node:fs";
import path from "node:path";
import { BRAND_LOGO } from "@/lib/brand";
import { getClientAssetsUrl } from "@/lib/domain";

export const asDataUri = (type: string, content: Buffer) => `data:${type};base64,${content.toString("base64")}`;

export const readPublic = (file: string) => fs.readFile(path.join(process.cwd(), "public", file));

export const loadLogo = async () => asDataUri("image/svg+xml", await readPublic(BRAND_LOGO.slice(1)));

/** Bytes of a stored image (`/images/...`) or of an absolute URL, `null` when it cannot be read. */
export async function fetchImage(source: string) {
  // Inside Docker the API is reached through its internal address, not the public one.
  const base =
    process.env.NEXT_PUBLIC_ASSETS_URL || process.env.INTERNAL_API_URL?.replace(/\/api\/v1$/, "") || getClientAssetsUrl();
  const url = /^https?:\/\//i.test(source) ? source : `${base}${source}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  return response?.ok ? Buffer.from(await response.arrayBuffer()) : null;
}
