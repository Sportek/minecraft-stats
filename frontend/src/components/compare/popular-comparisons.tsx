import { cn } from "@/lib/utils";
import { ruleClass } from "@/components/serveur/page/panel";
import ServerImage from "@/components/serveur/card/server-image";
import type { ServerRow } from "@/components/rankings/server-row";
import { Link } from "@/i18n/navigation";
import { comparePath, popularPairs } from "@/lib/compare-url";
import { getTranslations } from "next-intl/server";

export async function PopularComparisons({ servers }: Readonly<{ servers: ServerRow[] }>) {
  const t = await getTranslations("Compare.popular");
  const pairs = popularPairs(servers);
  if (pairs.length === 0) return null;

  return (
    <section className={cn(ruleClass, "space-y-5 sm:space-y-3")}>
      <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("title")}</h2>
      <ul className="grid gap-3 sm:gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {pairs.map((pair) => (
          <li key={pair[0].id} className="min-w-0">
            <Link href={comparePath(pair)} prefetch={false} className="flex h-full flex-col gap-2 rounded-lg border border-line bg-tile p-3 hover:bg-panel">
              <span className="flex items-center gap-2">
                <ServerImage imageUrl={pair[0].imageUrl} name={pair[0].name} className="size-9 rounded-sm" />
                <span aria-hidden="true" className="text-xs font-extrabold text-ink-muted">
                  VS
                </span>
                <ServerImage imageUrl={pair[1].imageUrl} name={pair[1].name} className="size-9 rounded-sm" />
              </span>
              <span className="text-sm font-bold break-words">{t("pair", { first: pair[0].name, second: pair[1].name })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
