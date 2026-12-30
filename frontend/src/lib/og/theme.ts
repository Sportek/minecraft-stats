import { IS_STAGING } from "@/lib/brand";

export const OG_COLORS = {
  ...(IS_STAGING
    ? { frame: "#b36b00", highlight: "#ffc266", shade: "#7a4900" }
    : { frame: "#0086e0", highlight: "#66c2ff", shade: "#005c99" }),
  navy: "#03205c",
  outline: "#020f2c",
  ink: "#071b3f",
  muted: "#4a5870",
};

export const bevel = (highlight: string, shade: string) => `inset 0 5px ${highlight}, inset 0 -8px ${shade}`;
