import { getTranslations } from "next-intl/server";

import { BrokenBlocks } from "@/components/not-found/broken-blocks";
import { BlockButton } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("Common.notFound");

  return (
    <main className="flex w-full flex-1 flex-col justify-center py-16 text-center">
      <BrokenBlocks title={t("title")} description={t("description")} allBroken={t("allBroken")} />
      <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
        <BlockButton asChild>
          <Link href="/">{t("backHome")}</Link>
        </BlockButton>
        <BlockButton asChild variant="stone">
          <Link href="/rankings/players">{t("seeServers")}</Link>
        </BlockButton>
      </div>
    </main>
  );
}
