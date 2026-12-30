import { BlockButton } from "@/components/ui/block-button";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";
import { bandClass } from "./section";

export async function AddServerBand({ locale }: Readonly<{ locale: string }>) {
  const t = await getTranslations("Home.addServer");
  const prefix = locale === "en" ? "" : `/${locale}`;

  return (
    <section className={cn(bandClass, "grid items-center gap-3 md:grid-cols-2")}>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
        <p className="text-sm text-ink-muted">{t("text")}</p>
      </div>
      <form action={`${prefix}/account/add-server`} className="flex flex-col gap-2 sm:flex-row">
        <input
          name="address"
          aria-label={t("address")}
          placeholder="play.example.net"
          className="h-11 min-w-0 flex-1 rounded-md border-2 border-navy bg-tile px-3 text-sm"
        />
        <BlockButton type="submit">{t("button")}</BlockButton>
      </form>
    </section>
  );
}
