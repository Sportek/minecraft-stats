import { localeOrigin } from "@/lib/domain-server";
import { loadLogo, readPublic } from "@/lib/server-assets";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { OgFrame } from "./frame";
import { OG_SIZE } from "./image";

// The image renderer reads neither WOFF2 nor variable fonts.
const FONTS = ([500, 700, 800] as const).flatMap((weight) =>
  ["latin", "latin-ext", "cyrillic"].map((subset) => ({ weight, file: `fonts/og/inter-${subset}-${weight}-normal.woff` }))
);

const loadFonts = () =>
  Promise.all(FONTS.map(async ({ weight, file }) => ({ name: "Inter", weight, data: await readPublic(file) })));

export async function ogResponse(locale: string, maxAge: number, content: (logo: string) => ReactNode) {
  const [logo, fonts] = await Promise.all([loadLogo(), loadFonts()]);
  return new ImageResponse(
    (
      <OgFrame logo={logo} domain={new URL(localeOrigin(locale)).host}>
        {content(logo)}
      </OgFrame>
    ),
    { ...OG_SIZE, fonts, headers: { "cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge}` } }
  );
}
