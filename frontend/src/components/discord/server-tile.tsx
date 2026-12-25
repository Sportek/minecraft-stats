import { LetterTile } from "@/components/ui/letter-tile";
import { cn } from "@/lib/utils";

interface ServerTileProps {
  name: string;
  icon: string | null;
  className: string;
}

export const ServerTile = ({ name, icon, className }: ServerTileProps) =>
  icon ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={icon} alt="" className={cn("shrink-0 rounded-md object-cover", className)} />
  ) : (
    <LetterTile name={name} className={cn("rounded-md", className)} />
  );
