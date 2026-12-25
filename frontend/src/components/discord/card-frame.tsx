import { BRAND_ENV } from "@/lib/brand";
import type { ReactNode } from "react";

export const CARD_WIDTH = 800;

export const CardFrame = ({ logo, children }: { logo: string; children: ReactNode }) => (
  <div className="dark" data-env={BRAND_ENV}>
    <div className="flex flex-col gap-6 bg-background p-8 font-[Inter] text-foreground" style={{ width: CARD_WIDTH }}>
      {children}
      <div className="flex items-center gap-2 text-base font-semibold text-muted-foreground">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="h-5 w-5" />
        minecraft-stats.com
      </div>
    </div>
  </div>
);
