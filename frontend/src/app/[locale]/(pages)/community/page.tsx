import type { Metadata } from "next";
import { Icon } from "@iconify/react/dist/iconify.js";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BotPreviews } from "@/components/community/bot-previews";
import { PageTitle, SectionTitle } from "@/components/content/headings";
import { BlockButton } from "@/components/ui/block-button";
import { BOT_INVITE_URL, DISCORD_INVITE_URL } from "@/lib/discord";
import { buildAlternates } from "@/lib/domain-server";
import { ogImage } from "@/lib/og/image";

export const generateMetadata = async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
  const { locale } = await params;
  const alternates = buildAlternates(locale, "/community");
  const t = await getTranslations({ locale, namespace: "Community" });
  const title = t("meta.title");
  const description = t("meta.description");

  const images = [ogImage(locale, "site", title)];

  return {
    title,
    description,
    openGraph: { title, description, images, type: "website", siteName: "Minecraft Stats", url: alternates.canonical },
    twitter: { card: "summary_large_image", title, description, images },
    alternates,
  };
};

const STEPS = [
  { key: "invite", command: null },
  { key: "server", command: "/setup server" },
  { key: "live", command: "/setup status" },
] as const;

const MORE_COMMANDS = [
  { key: "search", command: "/search" },
  { key: "vote", command: "/vote" },
  { key: "voters", command: "/voters" },
  { key: "remind", command: "/remind" },
  { key: "account", command: "/account" },
  { key: "status", command: "/setup status" },
  { key: "alerts", command: "/setup alerts" },
  { key: "weekly", command: "/setup weekly" },
] as const;

const Community = async ({ params }: { params: Promise<{ locale: string }> }) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Community");

  return (
    <main className="w-full flex-1 py-8 md:py-10">
      <PageTitle>{t("hero.title")}</PageTitle>
      <p className="mt-2 max-w-[62ch] text-[17px] text-ink-muted">{t("hero.subtitle")}</p>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <BlockButton asChild glint>
          <a href={BOT_INVITE_URL} target="_blank" rel="noopener noreferrer">
            <Icon icon="mdi:discord" />
            {t("hero.addBot")}
          </a>
        </BlockButton>
        <BlockButton asChild variant="discord">
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
            <Icon icon="mdi:discord" />
            {t("hero.join")}
          </a>
        </BlockButton>
      </div>

      <div className="mt-8">
        <BotPreviews locale={locale} />
      </div>

      <SectionTitle className="mt-10">{t("steps.title")}</SectionTitle>
      <ol className="grid gap-3 md:grid-cols-3 md:gap-[18px]">
        {STEPS.map(({ key, command }, index) => (
          <li key={key} className="flex items-start gap-3.5 rounded-lg border border-line bg-tile p-4 md:flex-col md:p-6">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-[5px] border-[3px] border-navy bg-(--medal-gold) pb-[3px] text-[17px] font-extrabold text-(--medal-gold-ink) shadow-[inset_0_3px_var(--medal-gold-light),inset_0_-4px_var(--medal-gold-shade)]"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="text-lg font-bold tracking-tight text-ink">{t(`steps.${key}.title`)}</h3>
              <p className="mt-1 text-[15px] text-ink-muted">{t(`steps.${key}.text`)}</p>
              {command && <code className="mt-2 block text-[15px] font-bold text-accent">{command}</code>}
            </div>
          </li>
        ))}
      </ol>

      <SectionTitle className="mt-10">{t("more.title")}</SectionTitle>
      <dl className="grid md:grid-cols-2 md:gap-x-10">
        {MORE_COMMANDS.map(({ key, command }) => (
          <div key={key} className="grid grid-cols-[7.75rem_minmax(0,1fr)] gap-3.5 border-t border-line py-3 text-[15px] md:grid-cols-[9.5rem_minmax(0,1fr)]">
            <dt>
              <code className="text-sm font-bold text-accent">{command}</code>
            </dt>
            <dd className="text-ink-muted">{t(`more.${key}`)}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
};

export default Community;
