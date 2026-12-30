import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { ServerTile } from "./server-tile";

interface CardHeaderProps {
  name: string;
  icon: string | null;
  subtitle: ReactNode;
  value?: { text: string; label: string; gold?: boolean } | null;
}

export const CardHeader = ({ name, icon, subtitle, value }: CardHeaderProps) => (
  <div className="flex items-center gap-5">
    <ServerTile name={name} icon={icon} className="size-[76px] text-3xl" />
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="truncate text-[42px] leading-[1.15] font-extrabold tracking-[-0.035em]">{name}</span>
      <span className="truncate text-2xl text-(--discord-muted)">{subtitle}</span>
    </div>
    {value && (
      <div className="flex shrink-0 flex-col items-end">
        <span
          className={cn(
            "text-[60px] leading-none font-extrabold tracking-[-0.035em] tabular-nums",
            value.gold ? "text-gold" : "text-data"
          )}
        >
          {value.text}
        </span>
        <span className="text-[23px] text-(--discord-muted)">{value.label}</span>
      </div>
    )}
  </div>
);
