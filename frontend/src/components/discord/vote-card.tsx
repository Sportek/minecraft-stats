import { CardFrame } from "./card-frame";
import { CardHeader } from "./card-header";

interface VoteCardProps {
  icon: string | null;
  name: string;
  prompt: string;
  count: string;
  countLabel: string;
}

export const VoteCard = ({ icon, name, prompt, count, countLabel }: VoteCardProps) => (
  <CardFrame>
    <CardHeader name={name} icon={icon} subtitle={prompt} value={{ text: count, label: countLabel, gold: true }} />
  </CardFrame>
);
