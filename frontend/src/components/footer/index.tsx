"use client";

import { DISCORD_INVITE_URL } from "@/lib/discord";
import { DEFAULT_DOMAIN, DOMAIN_CONFIG, getClientBackendUrl } from "@/lib/domain";
import { Icon } from "@iconify/react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import BrandLogo from "../brand-logo";
import RestrictedWidthLayout from "../restricted-width-layout";

const GITHUB_URL = "https://github.com/Sportek/minecraft-stats";

const linkClass = "hover:underline underline-offset-4 focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-[#66c2ff]";
const socialClass = `inline-flex size-9 items-center justify-center rounded-md hover:bg-white/10 ${linkClass}`;
const externalProps = { target: "_blank", rel: "noopener noreferrer" };

// The page is static for every domain: host-dependent values are only read once hydrated.
const subscribeToNothing = () => () => {};
const getHostname = () => window.location.hostname;
const getServerHostname = () => "";
const getServerBackendUrl = () => process.env.NEXT_PUBLIC_BACKEND_URL || DOMAIN_CONFIG[DEFAULT_DOMAIN].backendUrl;

interface FooterColumnProps {
  title: string;
  links: { href: string; label: string; external?: boolean }[];
}

const FooterColumn = ({ title, links }: Readonly<FooterColumnProps>) => (
  <nav aria-label={title}>
    <h3 className="mb-2 text-[15px] font-bold tracking-normal text-white">{title}</h3>
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} className={`block py-[5px] ${linkClass}`} {...(link.external && externalProps)}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

const Footer = ({ linkPages }: Readonly<{ linkPages: boolean }>) => {
  const t = useTranslations("Footer");
  const hostname = useSyncExternalStore(subscribeToNothing, getHostname, getServerHostname);
  const backendUrl = useSyncExternalStore(subscribeToNothing, getClientBackendUrl, getServerBackendUrl);
  const isMinecraftStatsDomain = hostname === "minecraft-stats.com" || hostname.endsWith(".minecraft-stats.com");
  const statusUrl = isMinecraftStatsDomain
    ? "https://status.minecraft-stats.com"
    : "https://status.minecraft-stats.fr";

  const product = [
    { href: "/", label: t("links.servers") },
    { href: "/rankings/players", label: t("links.rankings") },
    ...(linkPages
      ? [
          { href: "/creators", label: t("links.creators") },
          { href: "/links", label: t("links.linkPage") },
        ]
      : []),
    { href: "/account/add-server", label: t("links.addServer") },
  ];
  const resources = [
    { href: "/blog", label: t("links.blog") },
    { href: `${backendUrl}/docs`, label: t("links.api") },
    { href: "/community", label: t("links.community") },
    { href: GITHUB_URL, label: t("links.github"), external: true },
    { href: statusUrl, label: t("links.status"), external: true },
  ];
  const site = [
    { href: "/about", label: t("links.about") },
    { href: "/contact", label: t("links.contact") },
    { href: "/privacy", label: t("links.privacy") },
    { href: "/cgu", label: t("links.terms") },
  ];

  return (
    <footer className="bg-[#03205c] pt-11 pb-[30px] text-[15px] text-[#c9dbf5] dark:bg-[#071227]">
      <RestrictedWidthLayout>
        <div className="grid grid-cols-2 gap-[30px] lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <BrandLogo className="w-fit text-white" />
            <p className="mt-3 max-w-[34ch]">{t("tagline")}</p>
            <div className="mt-3 -ml-2 flex gap-1">
              <Link href={GITHUB_URL} aria-label="GitHub" className={socialClass} {...externalProps}>
                <Icon icon="mdi:github" className="size-5" />
              </Link>
              <Link href={DISCORD_INVITE_URL} aria-label="Discord" className={socialClass} {...externalProps}>
                <Icon icon="mdi:discord" className="size-5" />
              </Link>
            </div>
          </div>
          <FooterColumn title={t("sections.product")} links={product} />
          <FooterColumn title={t("sections.resources")} links={resources} />
          <FooterColumn title={t("sections.site")} links={site} />
        </div>

        <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-[#29447c] pt-[18px] text-sm">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>
            {t("craftedBy")}{" "}
            <Link href="https://sportek.dev" className={`font-semibold text-white ${linkClass}`} {...externalProps}>
              Sportek
            </Link>
            {isMinecraftStatsDomain && (
              <>
                {" · "}
                {t("domainDonatedBy")}{" "}
                <Link href="https://pol.tf" className={`font-semibold text-white ${linkClass}`} {...externalProps}>
                  Pol Marnette
                </Link>
              </>
            )}
          </p>
        </div>
      </RestrictedWidthLayout>
    </footer>
  );
};

export default Footer;
