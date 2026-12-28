import { CreatorCard } from "@/components/creators/creator-card";
import { getCreators } from "@/http/link-page";
import { getTranslations } from "next-intl/server";

export async function ServerCreators({ serverId }: Readonly<{ serverId: number }>) {
  const creators = await getCreators(serverId).catch(() => null);
  if (!creators?.length) return null;
  const t = await getTranslations("Creators.server");

  return (
    <section className="space-y-3 pb-8">
      <h2 className="text-lg font-semibold text-foreground">{t("title")}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map((creator) => (
          <li key={creator.handle}>
            <CreatorCard creator={creator} />
          </li>
        ))}
      </ul>
    </section>
  );
}
