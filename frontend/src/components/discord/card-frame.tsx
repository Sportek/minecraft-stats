import { BRAND_ENV } from "@/lib/brand";
import type { ReactNode } from "react";

export const CARD_WIDTH = 800;

export const CardFrame = ({ children }: { children: ReactNode }) => (
  <div className="dark" data-env={BRAND_ENV}>
    <div
      className="flex flex-col gap-[26px] bg-(--discord-bg) px-[10px] py-[14px] font-[Inter] leading-normal text-(--discord-ink)"
      style={{ width: CARD_WIDTH }}
    >
      {children}
    </div>
  </div>
);
