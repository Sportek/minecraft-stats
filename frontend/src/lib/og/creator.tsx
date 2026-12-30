import { BRAND_ICONS } from "@/components/link-page/platform-icon";
import { readableOn } from "@/lib/link-page";
import type { LinkPage } from "@/types/link-page";
import { ellipsis, Tile } from "./parts";
import { printable } from "./text";
import { loadPicture } from "./picture";
import { ogResponse } from "./response";
import { bevel, OG_COLORS } from "./theme";

const MAX_PLATFORMS = 6;
const AVATAR = 230;

const platformsOf = (page: LinkPage) =>
  [...new Map(page.blocks.flatMap(({ items }) => items).flatMap(({ platform }) => (platform ? [[platform.id, platform]] : []))).values()]
    .slice(0, MAX_PLATFORMS);

export async function creatorImage(page: LinkPage) {
  const platforms = platformsOf(page);
  const [avatar, icons] = await Promise.all([
    loadPicture(page.avatarUrl, AVATAR, AVATAR),
    Promise.all(platforms.map(({ iconUrl }) => loadPicture(iconUrl, 56, 56))),
  ]);

  return ogResponse(page.locale, 60, () => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "34px 44px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        {avatar ? (
          <img src={avatar} alt="" width={AVATAR} height={AVATAR} style={{ borderRadius: 20 }} />
        ) : (
          <div
            style={{
              display: "flex",
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "center",
              width: AVATAR,
              height: AVATAR,
              borderRadius: 20,
              background: page.accentColor ?? OG_COLORS.navy,
              color: readableOn(page.accentColor ?? OG_COLORS.navy),
              fontSize: 116,
              fontWeight: 800,
            }}
          >
            {page.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ ...ellipsis, fontSize: 104, lineHeight: 1.15, fontWeight: 800, letterSpacing: "-0.035em" }}>
            {printable(page.displayName)}
          </div>
          <div style={{ ...ellipsis, fontSize: 46, color: OG_COLORS.muted }}>{`@${page.handle}`}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 36 }}>
        {platforms.map(({ id, name, color }, index) => {
          const brand = BRAND_ICONS[name.toLowerCase()];
          const icon = icons[index];
          return (
            <Tile
              key={id}
              size={104}
              outline={5}
              face={{
                background: color,
                ...bevel(OG_COLORS.tileLight, OG_COLORS.tileShade),
                color: readableOn(color),
                fontSize: 44,
                fontWeight: 800,
              }}
            >
              {icon ? (
                <img src={icon} alt="" width={48} height={48} />
              ) : brand ? (
                <svg width={48} height={48} viewBox="0 0 24 24" fill={readableOn(color)}>
                  <path d={brand.path} />
                </svg>
              ) : (
                name.charAt(0).toUpperCase()
              )}
            </Tile>
          );
        })}
      </div>
    </div>
  ));
}
