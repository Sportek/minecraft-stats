import { asDataUri, fetchImage } from "@/lib/server-assets";
import sharp from "sharp";

/** The image renderer decodes neither WebP nor pixel art upscaling, so both happen here. */
export async function loadPicture(source: string | null, width: number, height: number, pixelated = false) {
  const content = source ? await fetchImage(source) : null;
  if (!content) return null;

  const png = await sharp(content)
    .resize(width, height, { kernel: pixelated ? "nearest" : "lanczos3" })
    .png()
    .toBuffer()
    .catch(() => null);
  return png && asDataUri("image/png", png);
}
