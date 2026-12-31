import { PixelArrow } from "@/components/ui/pixel-arrow";
import { Link } from "@/i18n/navigation";

/** "Back to list" link with an arrow, shared across admin detail/form pages. */
export const AdminBackLink = ({ href, label }: { href: string; label: string }) => (
  <Link
    href={href}
    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-accent transition-colors hover:text-accent/80"
  >
    <PixelArrow name="arrow-left" />
    {label}
  </Link>
);
