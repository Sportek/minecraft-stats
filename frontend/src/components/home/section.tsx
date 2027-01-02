import { linkClass } from "@/components/serveur/page/panel";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  link?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}

export function HomeSection({ title, link, className, children }: Readonly<SectionProps>) {
  return (
    <section className={cn("space-y-5 sm:space-y-3", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
        {link && (
          <Link href={link.href} className={cn(linkClass, "shrink-0")}>
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Sky tinted box of the calls to action. */
export const bandClass = "bg-sky px-5 py-8 max-sm:-mx-5 sm:rounded-lg sm:p-6";

/** Same tint, stretched to both edges of the screen. */
export const fullBandClass = "bg-sky py-8 shadow-[0_0_0_100vmax_var(--sky)] [clip-path:inset(0_-100vmax)] sm:py-10";
