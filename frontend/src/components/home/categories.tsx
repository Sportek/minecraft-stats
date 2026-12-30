import { categoryIcon, useCategoryLabel } from "@/components/rankings/categories";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/types/server";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { HomeSection } from "./section";

export function Categories({ categories, counts }: Readonly<{ categories: Category[]; counts: Record<string, number> }>) {
  const t = useTranslations("Home.categories");
  const label = useCategoryLabel();
  const sorted = [...categories].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));

  return (
    <HomeSection title={t("title")} link={{ href: "/rankings/players", label: t("all") }}>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-5">
        {sorted.map((category) => (
          <li key={category.id}>
            <Link href={`/rankings/players?cat=${category.id}`} className="flex h-full items-center gap-2 rounded-lg border border-line bg-tile p-2 hover:bg-panel md:flex-col md:items-start md:gap-3 md:p-3">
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
