import { cn } from "@/lib/utils";
import { CardFrame } from "./card-frame";
import { CardHeader } from "./card-header";

export type AlertKind = "offline" | "online" | "record";

const TONES: Record<AlertKind, string> = {
  offline: "text-(--discord-offline)",
  online: "text-(--discord-online)",
  record: "text-gold",
};

interface AlertCardProps {
  icon: string | null;
  name: string;
  kind: AlertKind;
  headline: string;
  value: string | null;
  valueLabel: string;
}

export const AlertCard = ({ icon, name, kind, headline, value, valueLabel }: AlertCardProps) => (
  <CardFrame>
    <CardHeader
      name={name}
      icon={icon}
      subtitle={<span className={cn("font-bold", TONES[kind])}>{headline}</span>}
      value={value ? { text: value, label: valueLabel, gold: kind === "record" } : null}
    />
  </CardFrame>
);
