import { BlockButton } from "@/components/ui/block-button";
import { getTranslations } from "next-intl/server";
import { InventoryBar } from "./inventory-bar";
import type { ServerRow } from "@/components/rankings/server-row";
import { bandClass } from "./section";

export async function Hero({ locale, servers, totalServers }: Readonly<{ locale: string; servers: ServerRow[]; totalServers: number | undefined }>) {
  const t = await getTranslations("Home.hero");
  const prefix = locale === "en" ? "" : `/${locale}`;

  return (
    <section className={bandClass}>
      <h1 className="max-w-4xl text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl">{t("title")}</h1>
      <p className="mt-2 text-ink-muted">{t("subtitle", { count: totalServers ?? 0 })}</p>

      <form action={`${prefix}/rankings/players`} className="mt-4 flex max-w-2xl gap-2 rounded-md border-2 border-navy bg-tile p-1">
        <input
          type="search"
          name="q"
          aria-label={t("searchPlaceholder")}
          placeholder={t("searchPlaceholder")}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
        />
        <BlockButton type="submit" size="sm">
          {t("search")}
        </BlockButton>
      </form>

      {servers.length > 0 && <InventoryBar servers={servers} />}
    </section>
  );
}
