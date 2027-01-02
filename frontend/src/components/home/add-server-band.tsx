import { BlockButton } from "@/components/ui/block-button";
import { cn } from "@/lib/utils";
import { getPathname } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { bandClass } from "./section";

export async function AddServerBand({ locale }: Readonly<{ locale: string }>) {
  const t = await getTranslations("Home.addServer");

  return (
    <section className={cn(bandClass, "grid items-center gap-5 sm:gap-3 md:grid-cols-2")}>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
        <p className="text-sm text-ink-muted">{t("text")}</p>
      </div>
      <form action={getPathname({ href: "/account/add-server", locale })} className="flex flex-col gap-3.5 sm:flex-row sm:gap-2">
        <input
          name="address"
          aria-label={t("address")}
          placeholder="play.example.net"
          className="h-11.5 min-w-0 shrink-0 sm:flex-1 rounded-md border-2 border-navy bg-tile px-3 text-sm focus:outline-[3px] focus:outline-offset-1 focus:outline-(--block-focus)"
        />
        <BlockButton type="submit">{t("button")}</BlockButton>
      </form>
    </section>
  );
}
