import { BlockButton } from "@/components/ui/block-button";
import { BOT_INVITE_URL, DISCORD_INVITE_URL } from "@/lib/discord";
import { useTranslations } from "next-intl";

export function DiscordBand() {
  const t = useTranslations("Home.discord");

  return (
    <section className="flex flex-col gap-5 sm:gap-4 bg-(--discord) px-5 py-8 text-white max-sm:-mx-5 sm:rounded-lg sm:p-6 md:flex-row md:items-center md:justify-between">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
        <p className="text-sm text-white/85">{t("text")}</p>
      </div>
      <div className="flex flex-wrap gap-3.5 sm:gap-2">
        <BlockButton asChild variant="white" className="max-sm:w-full">
          <a href={BOT_INVITE_URL} target="_blank" rel="noopener noreferrer">
            {t("addBot")}
          </a>
        </BlockButton>
        <BlockButton asChild variant="discord" className="max-sm:w-full">
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
            {t("join")}
          </a>
        </BlockButton>
      </div>
    </section>
  );
}
