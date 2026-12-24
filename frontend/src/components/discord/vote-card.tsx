import { CardFrame } from "./card-frame";
import { ServerTile } from "./server-tile";

interface VoteCardProps {
  logo: string;
  icon: string | null;
  name: string;
  prompt: string;
  count: string;
  countLabel: string;
}

export const VoteCard = ({ logo, icon, name, prompt, count, countLabel }: VoteCardProps) => (
  <CardFrame logo={logo}>
    <div className="flex items-center gap-5">
      <ServerTile name={name} icon={icon} className="h-20 w-20 text-3xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="truncate text-4xl font-extrabold tracking-tight">{name}</span>
        <span className="text-lg text-muted-foreground">{prompt}</span>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="text-5xl font-extrabold tabular-nums text-accent">{count}</span>
        <span className="text-lg text-muted-foreground">{countLabel}</span>
      </div>
    </div>
  </CardFrame>
);
