import type { ReactNode } from "react";
import { OG_COLORS } from "./theme";

const Band = ({ edge, height, color }: { edge: "top" | "bottom"; height: number; color: string }) => (
  <div style={{ position: "absolute", left: 8, right: 8, [edge]: 8, height, background: color }} />
);

/** The raised blue frame around the white card, with the domain under it. */
export const OgFrame = ({ logo, domain, children }: { logo: string; domain: string; children: ReactNode }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      position: "relative",
      padding: 44,
      background: OG_COLORS.frame,
      border: `8px solid ${OG_COLORS.navy}`,
      color: OG_COLORS.ink,
      fontFamily: "Inter",
      fontWeight: 500,
    }}
  >
    <Band edge="top" height={12} color={OG_COLORS.highlight} />
    <Band edge="bottom" height={16} color={OG_COLORS.shade} />
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: 462,
        overflow: "hidden",
        background: OG_COLORS.paper,
        border: `6px solid ${OG_COLORS.navy}`,
        borderRadius: 12,
      }}
    >
      {children}
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: "auto", color: OG_COLORS.paper, fontSize: 28, fontWeight: 700 }}>
      <div style={{ display: "flex", background: OG_COLORS.paper, borderRadius: 6, padding: 4 }}>
        <img src={logo} alt="" width={32} height={32} />
      </div>
      {domain}
    </div>
  </div>
);
