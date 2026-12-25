import { cn } from "@/lib/utils";
import { CardFrame } from "./card-frame";
import { ServerTile } from "./server-tile";

export type AlertKind = "offline" | "online" | "record";

const TONES: Record<AlertKind, string> = {
  offline: "text-destructive",
  online: "text-success",
  record: "text-accent",
};

interface AlertCardProps {
  logo: string;
  icon: string | null;
  name: string;
  kind: AlertKind;
  headline: string;
  value: string | null;
  valueLabel: string;
}

export const AlertCard = ({ logo, icon, name, kind, headline, value, valueLabel }: AlertCardProps) => (
  <CardFrame logo={logo}>
    <div className="flex items-center gap-5">
      <ServerTile name={name} icon={icon} className="h-20 w-20 text-3xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="truncate text-4xl font-extrabold tracking-tight">{name}</span>
        <span className={cn("text-2xl font-bold", TONES[kind])}>{headline}</span>
      </div>
      {value && (
        <div className="flex shrink-0 flex-col items-end">
          <span className="text-5xl font-extrabold tabular-nums text-accent">{value}</span>
          <span className="text-lg text-muted-foreground">{valueLabel}</span>
        </div>
      )}
    </div>
  </CardFrame>
);
