import { asDataUri, fetchImage, readPublic } from "@/lib/server-assets";

export const loadCardCss = async () => (await readPublic("discord/cards.css")).toString("utf8");

// The renderer only loads `data:` images, so server icons travel inside the HTML.
export async function loadIcon(imageUrl: string | null) {
  const content = imageUrl ? await fetchImage(`${imageUrl}.png`) : null;
  return content && asDataUri("image/png", content);
}
