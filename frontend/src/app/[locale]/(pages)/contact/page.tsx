import { DISCORD_INVITE_URL } from "@/lib/discord";
import Image from "next/image";
import { PageTitle } from "@/components/content/headings";
import { BlockButton } from "@/components/ui/block-button";
import { buildAlternates } from "@/lib/domain-server";
import { Icon } from "@iconify/react";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ogImage } from "@/lib/og/image";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> => {
  const { locale } = await params;
  const { canonical, languages } = buildAlternates(locale, "/contact");
  const t = await getTranslations({ locale, namespace: "StaticPages" });

  return {
    title: t("contact.meta.title"),
    description: t("contact.meta.description"),
    keywords: t("contact.meta.keywords"),
    openGraph: {
      title: t("contact.meta.ogTitle"),
      images: [ogImage(locale, "site", "Minecraft Stats")],
      description: t("contact.meta.ogDescription"),
      type: "website",
      url: canonical,
    },
    alternates: {
      canonical,
      languages,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
};

// Real contact channels, since there is no contact-form backend.
const CHANNELS = [
  {
    key: "discord",
    href: DISCORD_INVITE_URL,
    external: true,
    button: "discord",
    icon: (
      <span className="grid size-10 place-items-center rounded-lg bg-(--discord) text-(--block-on-color)">
        <Icon icon="mdi:discord" className="size-6" />
      </span>
    ),
  },
  {
    key: "github",
    href: "https://github.com/Sportek/minecraft-stats",
    external: true,
    button: "stone",
    icon: (
      <span className="grid size-10 place-items-center rounded-lg bg-ink text-page">
        <Icon icon="mdi:github" className="size-6" />
      </span>
    ),
  },
  {
    key: "email",
    href: "mailto:contact@minecraft-stats.com",
    external: false,
    button: "blue",
    icon: <Image src="/images/icons/email.webp" alt="" width={40} height={40} className="size-10" />,
  },
] as const;

const Contact = async ({ params }: { params: Promise<{ locale: string }> }) => {
  setRequestLocale((await params).locale);
  const t = await getTranslations("StaticPages.contact");

  return (
    <main className="w-full flex-1 py-8 md:py-10">
      <PageTitle>{t("title")}</PageTitle>

      <ul className="mt-6 grid gap-3 md:grid-cols-3 md:gap-[18px]">
        {CHANNELS.map(({ key, href, external, button, icon }) => (
          <li key={key} className="flex min-w-0 flex-col rounded-lg border border-line bg-tile p-4 md:p-6">
            <div className="flex flex-1 gap-3.5 md:flex-col">
              <span className="shrink-0">{icon}</span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-ink">{t(`channels.${key}.name`)}</h2>
                <p className="mt-1 text-[15px] text-ink-muted">{t(`channels.${key}.description`)}</p>
              </div>
            </div>
            <BlockButton asChild variant={button} className="mt-4 w-full">
              <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                {t(`channels.${key}.cta`)}
              </a>
            </BlockButton>
          </li>
        ))}
      </ul>
    </main>
  );
};

export default Contact;
