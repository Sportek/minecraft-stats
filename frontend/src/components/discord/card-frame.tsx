import { BRAND_ENV, IS_STAGING } from "@/lib/brand";
import type { CSSProperties, ReactNode } from "react";

export const CARD_WIDTH = 800;

// Fixed colours: the image is posted inside Discord, whatever its theme.
const PALETTE = {
  "--card-line": IS_STAGING ? "#ffad33" : "#0099ff",
  "--card-value": IS_STAGING ? "#ffc266" : "#4db8ff",
  "--card-second": IS_STAGING ? "#3aa9ff" : "#ffc52b",
} as CSSProperties;

export const CardFrame = ({ children }: { children: ReactNode }) => (
  <div className="dark" data-env={BRAND_ENV}>
    <div
      className="flex flex-col gap-[26px] bg-[#2b2d31] px-[10px] py-[14px] font-[Inter] leading-normal text-[#f2f3f5]"
      style={{ width: CARD_WIDTH, ...PALETTE }}
    >
      {children}
    </div>
  </div>
);
