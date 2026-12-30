import type { Metadata } from "next";
import { Icon } from "@iconify/react/dist/iconify.js";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BotPreviews } from "@/components/community/bot-previews";
import { Button } from "@/components/ui/button";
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
  { key: "invite", commands: null },
  { key: "server", commands: "/setup server" },
  { key: "live", commands: "/setup status · alerts · weekly" },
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

  const joinButton = (
    <Button asChild variant="outline" size="lg" className="gap-2 px-5">
      <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
        <Icon icon="mdi:discord" className="h-5 w-5" />
        {t("hero.join")}
      </a>
    </Button>
  );

  return (
    <main className="flex w-full flex-1 flex-col gap-10 pb-12">
      <section className="w-full pt-10 md:pt-14">
        <h1 className="max-w-3xl text-3xl font-extrabold leading-[1.08] tracking-tight text-balance text-foreground sm:text-4xl md:text-5xl">
          {t.rich("hero.title", { accent: (chunks) => <span className="text-accent">{chunks}</span> })}
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">{t("hero.subtitle")}</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="accent" size="lg" className="gap-2 px-5 font-semibold">
            <a href={BOT_INVITE_URL} target="_blank" rel="noopener noreferrer">
              <Icon icon="mdi:discord" className="h-5 w-5" />
              {t("hero.addBot")}
            </a>
          </Button>
          {joinButton}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{t("commands.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("commands.example")}</p>
        </div>
        <BotPreviews locale={locale} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{t("more.title")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MORE_COMMANDS.map(({ key, command }) => (
            <li key={key} className="rounded-xl border border-border bg-card p-4">
              <code className="text-sm font-semibold text-accent">{command}</code>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(`more.${key}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{t("steps.title")}</h2>

        <ol className="grid divide-y divide-border rounded-xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map(({ key, commands }) => (
            <li key={key} className="px-6 py-5">
              <h3 className="text-sm font-semibold text-foreground">{t(`steps.${key}.title`)}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(`steps.${key}.text`)}</p>
              {commands && <code className="mt-3 block text-xs font-semibold text-accent">{commands}</code>}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{t("help.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("help.text")}</p>
        </div>
        {joinButton}
      </section>
    </main>
  );
};

export default Community;
