import { ORANGE_THEME } from "@/lib/brand";
import tokens from "@/lib/theme-tokens.json";

// Generated from globals.css by scripts/build-card-css.mjs.
const theme = { ...tokens.light, ...(ORANGE_THEME ? tokens.staging : {}) };

export const OG_COLORS = {
  frame: theme["block-blue"],
  highlight: theme["block-blue-highlight"],
  shade: theme["block-blue-shade"],
  navy: theme.navy,
  paper: theme["og-paper"],
  ink: theme["og-ink"],
  muted: theme["og-muted"],
  slot: theme["og-slot"],
  slotInk: theme["og-slot-ink"],
  slotLight: theme["og-slot-light"],
  slotShade: theme["og-slot-shade"],
  tileLight: theme["og-tile-light"],
  tileShade: theme["og-tile-shade"],
};

// Borders rather than inset shadows, which the renderer is about four times slower to draw.
export const bevel = (highlight: string, shade: string) => ({
  borderTop: `5px solid ${highlight}`,
  borderBottom: `8px solid ${shade}`,
});

const medal = (metal: "gold" | "silver" | "bronze") => ({
  background: theme[`medal-${metal}`],
  color: theme[`medal-${metal}-ink`],
  ...bevel(theme[`medal-${metal}-light`], theme[`medal-${metal}-shade`]),
});

export const MEDALS = [medal("gold"), medal("silver"), medal("bronze")];
