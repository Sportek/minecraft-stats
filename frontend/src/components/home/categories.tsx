import { categoryIcon, useCategoryLabel } from "@/components/rankings/categories";
import { groupClass } from "@/components/serveur/page/panel";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/server";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { HomeSection } from "./section";

export function Categories({ categories, counts }: Readonly<{ categories: Category[]; counts: Record<string, number> }>) {
  const t = useTranslations("Home.categories");
  const label = useCategoryLabel();
  // Ten fill two rows on desktop, eight fill four on phones.
  const busiest = [...categories].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)).slice(0, 10);

  return (
    <HomeSection title={t("title")} link={{ href: "/rankings/players", label: t("all") }}>
      <ul className="grid grid-cols-2 max-sm:gap-x-5 max-sm:border-t-2 max-sm:border-line sm:gap-3 md:grid-cols-5">
        {busiest.map((category, index) => (
          <li key={category.id} className={cn("max-sm:border-b max-sm:border-line", index >= 8 && "max-md:hidden")}>
            <Link href={`/rankings/players?cat=${category.id}`} className={cn(groupClass, "flex h-full items-center gap-2 py-3.5 hover:bg-panel sm:p-2 md:flex-col md:gap-3 md:p-3 md:text-center")}>
              <Image src={`/images/icons/${categoryIcon(category.name)}.webp`} alt="" width={60} height={60} className="size-8 shrink-0 md:size-15" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold break-words hyphens-auto md:text-sm">{label(category.name)}</span>
                <span className="block text-xs text-ink-muted">{t("servers", { count: counts[category.id] ?? 0 })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
