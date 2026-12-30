import type { CSSProperties, ReactNode } from "react";
import { bevel, OG_COLORS } from "./theme";

export const ellipsis: CSSProperties = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export const Body = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "38px 44px" }}>{children}</div>
);

interface HeaderProps {
  picture: ReactNode;
  title: string;
  subtitle: string;
  value: { text: string; label: string } | null;
  compact?: boolean;
}

export const Header = ({ picture, title, subtitle, value, compact }: HeaderProps) => (
  <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
    {picture}
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
      <div style={{ ...ellipsis, fontSize: compact ? 50 : title.length > 16 ? 56 : 76, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.035em" }}>
        {title}
      </div>
      <div style={{ ...(compact ? { display: "flex" } : ellipsis), marginTop: 6, fontSize: compact ? 29 : 34, color: OG_COLORS.muted }}>
        {subtitle}
      </div>
    </div>
    {value && (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
        <div style={{ fontSize: compact ? 92 : 104, lineHeight: 1, fontWeight: 800, letterSpacing: "-0.035em" }}>
          {value.text}
        </div>
        <div style={{ fontSize: 32, color: OG_COLORS.muted }}>{value.label}</div>
      </div>
    )}
  </div>
);

export const Slots = ({ slots }: { slots: { value: string; label: string }[] }) => (
  <div style={{ display: "flex", gap: 6, marginTop: "auto", padding: 6, background: OG_COLORS.navy, borderRadius: 10 }}>
    {slots.map(({ value, label }) => (
      <div
        key={label}
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: "17px 24px 18px",
          background: OG_COLORS.slot,
          borderRadius: 4,
          ...bevel(OG_COLORS.slotLight, OG_COLORS.slotShade),
          color: OG_COLORS.slotInk,
        }}
      >
        <div style={{ fontSize: 50, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.035em" }}>{value}</div>
        <div style={{ fontSize: 28 }}>{label}</div>
      </div>
    ))}
  </div>
);

interface TileProps {
  size: number;
  outline: number;
  face: CSSProperties;
  children: ReactNode;
}

export const Tile = ({ size, outline, face, children }: TileProps) => (
  <div style={{ display: "flex", width: size, height: size, padding: outline, background: OG_COLORS.navy, borderRadius: outline * 2 }}>
    <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", borderRadius: outline, ...face }}>
      {children}
    </div>
  </div>
);
