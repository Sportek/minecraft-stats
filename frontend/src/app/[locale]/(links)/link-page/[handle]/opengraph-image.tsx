import { loadLogo } from "@/app/api/discord-cards/assets";
import { getLinkPage } from "@/http/link-page";
import { resolveAssetUrl } from "@/lib/domain";
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import sharp from "sharp";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

// The image renderer cannot decode WebP, the format avatars are stored in.
async function loadAvatar(avatarUrl: string | null) {
  if (!avatarUrl) return null;
  const response = await fetch(resolveAssetUrl(avatarUrl), { signal: AbortSignal.timeout(3000) }).catch(
    () => null,
  );
  if (!response?.ok) return null;
  const png = await sharp(Buffer.from(await response.arrayBuffer())).resize(240, 240).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

export default async function OpenGraphImage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const page = await getLinkPage(handle);
  if (!page) notFound();

  const accent = page.accentColor ?? "#1aa3ff";
  const [avatar, logo] = await Promise.all([loadAvatar(page.avatarUrl), loadLogo()]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          padding: 64,
          background: "#09090b",
          color: "#fafafa",
          borderBottom: `16px solid ${accent}`,
        }}
      >
        {avatar ? (
          <img src={avatar} alt="" width={240} height={240} style={{ borderRadius: 56 }} />
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 240,
              height: 240,
              borderRadius: 56,
              background: accent,
              fontSize: 112,
            }}
          >
            {page.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div style={{ display: "flex", fontSize: 72 }}>{page.displayName}</div>
        <div style={{ display: "flex", fontSize: 36, color: "#a1a1aa" }}>@{page.handle}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28 }}>
          <img src={logo} alt="" width={40} height={38} />
          Minecraft Stats
        </div>
      </div>
    ),
    size,
  );
}
