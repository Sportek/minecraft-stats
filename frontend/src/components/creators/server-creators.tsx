import { linkClass, panelClass } from "@/components/serveur/page/panel";
import { Link } from "@/i18n/navigation";
import { getCreators } from "@/http/link-page";
import { resolveAssetUrl } from "@/lib/domain";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";
import Image from "next/image";

export async function ServerCreators({ serverId }: Readonly<{ serverId: number }>) {
  const creators = await getCreators(serverId).catch(() => null);
  if (!creators?.length) return null;
  const t = await getTranslations("Creators.server");

  return (
    <section className={cn(panelClass, "flex flex-col gap-3 p-4 sm:p-5")}>
      <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <ul className="space-y-2">
        {creators.map((creator) => (
          <li key={creator.handle}>
            <a href={linkPageShareUrl(creator)} className="flex items-center gap-3 rounded-md py-1 hover:bg-panel">
              {creator.avatarUrl ? (
                <Image src={resolveAssetUrl(creator.avatarUrl)} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md object-cover" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent font-extrabold text-accent-foreground">
                  {creator.displayName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-semibold">{creator.displayName}</span>
                <span className="block truncate text-sm text-ink-muted">
                  {creator.platforms.map((platform) => platform.name).join(", ")}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <Link href="/links" className={cn(linkClass, "mt-auto self-start")}>
        {t("create")}
      </Link>
    </section>
  );
}
