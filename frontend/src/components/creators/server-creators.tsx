import { groupClass, linkClass, listRuleClass, ruleClass } from "@/components/serveur/page/panel";
import { Link } from "@/i18n/navigation";
import { getCreators } from "@/http/link-page";
import { CreatorAvatar } from "@/components/creators/creator-avatar";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

export async function ServerCreators({ serverId }: Readonly<{ serverId: number }>) {
  const creators = await getCreators({ serverId }).catch(() => null);
  if (!creators?.length) return null;
  const t = await getTranslations("Creators.server");

  return (
    <section className={cn(groupClass, ruleClass, "flex flex-col gap-5 sm:gap-3 sm:p-5")}>
      <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <ul className={cn(listRuleClass, "space-y-2")}>
        {creators.map((creator) => (
          <li key={creator.handle}>
            <a href={linkPageShareUrl(creator)} className="flex items-center gap-3 rounded-md py-1 hover:bg-panel">
              <CreatorAvatar name={creator.displayName} url={creator.avatarUrl} size={36} />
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
