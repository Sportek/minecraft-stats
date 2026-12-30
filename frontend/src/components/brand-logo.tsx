import { BRAND_LOGO } from "@/lib/brand";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

interface BrandLogoProps {
  className?: string;
  size?: number;
}

/** Minecraft Stats brand mark (ascending-bars logo + wordmark), reused in the header, footer and link pages. */
const BrandLogo = ({ className, size = 34 }: BrandLogoProps) => (
  <Link href="/" className={cn("flex items-center gap-2.5 whitespace-nowrap text-[19px] text-ink", className)}>
    <Image src={BRAND_LOGO} alt="" width={size} height={size} priority />
    <span className="font-bold tracking-[-0.03em]">Minecraft Stats</span>
  </Link>
);

export default BrandLogo;
