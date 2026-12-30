import { LetterTile } from "@/components/ui/letter-tile";
import { resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import Image from "next/image";

const SIZES = { 56: "size-14 text-2xl", 96: "size-24 text-4xl" } as const;

interface AvatarImageProps {
  name: string;
  url: string | null;
  size: keyof typeof SIZES;
  className?: string;
  priority?: boolean;
}

/** A creator's picture, or their initial. */
export function AvatarImage({ name, url, size, className, priority }: Readonly<AvatarImageProps>) {
  if (url) {
    return (
      <Image
        src={resolveAssetUrl(url)}
        alt=""
        width={size}
        height={size}
        priority={priority}
        className={cn(SIZES[size], "shrink-0 rounded-lg object-cover", className)}
      />
    );
  }
  return <LetterTile name={name} className={cn(SIZES[size], "rounded-lg", className)} />;
}
