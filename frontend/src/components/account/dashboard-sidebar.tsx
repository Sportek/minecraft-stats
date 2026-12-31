"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { BlockButton } from "@/components/ui/block-button";
import Image from "next/image";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { getLinkPlatforms } from "@/http/link-editor";
import useSWR from "swr";
import { useCollapsedGroups } from "@/hooks/use-collapsed-groups";

interface NavItem {
  href: string;
  key: string;
  icon: string;
  roles?: string[];
}

interface NavGroup {
  key: string;
  items: NavItem[];
}

const ADMIN_ONLY = ["admin"];
const MODERATORS = ["admin", "support"];
const WRITERS = ["admin", "writer"];

const GROUPS: NavGroup[] = [
  {
    key: "servers",
    items: [
      { href: "/account/my-servers", key: "myServers", icon: "tracked-servers" },
      { href: "/account/add-server", key: "addServer", icon: "plus" },
    ],
  },
  {
    key: "links",
    items: [
      { href: "/account/links", key: "linkPage", icon: "links" },
      { href: "/account/links/stats", key: "linkStats", icon: "chart" },
    ],
  },
  {
    key: "account",
    items: [
      { href: "/account/settings", key: "profile", icon: "settings" },
      { href: "/account/api-tokens", key: "apiTokens", icon: "tokens" },
    ],
  },
  {
    key: "moderation",
    items: [
      { href: "/admin/servers-pending", key: "serversPending", icon: "moderation", roles: MODERATORS },
      { href: "/admin/ownership-claims", key: "ownershipClaims", icon: "verified", roles: MODERATORS },
      { href: "/admin/link-pages", key: "linkPages", icon: "view", roles: MODERATORS },
      { href: "/admin/boost-reports", key: "boostReports", icon: "fire", roles: ADMIN_ONLY },
      { href: "/admin/vote-reports", key: "voteReports", icon: "votes", roles: ADMIN_ONLY },
    ],
  },
  {
    key: "content",
    items: [
      { href: "/admin/posts", key: "articles", icon: "blog", roles: WRITERS },
      { href: "/admin/advertisements", key: "advertisements", icon: "advertising", roles: ADMIN_ONLY },
    ],
  },
  {
    key: "administration",
    items: [
      { href: "/admin/analytics", key: "analytics", icon: "records", roles: ADMIN_ONLY },
      { href: "/admin/users", key: "users", icon: "online-players", roles: ADMIN_ONLY },
      { href: "/admin/link-platforms", key: "linkPlatforms", icon: "others", roles: ADMIN_ONLY },
      { href: "/admin/webhooks", key: "webhooks", icon: "update", roles: ADMIN_ONLY },
    ],
  },
];

const LINK_PAGE_HREFS = new Set(["/account/links", "/account/links/stats", "/admin/link-pages", "/admin/link-platforms"]);

const matches = (pathname: string | null, href: string) =>
  pathname === href || (pathname?.startsWith(`${href}/`) ?? false);

// Only the most specific entry lights up when one path is nested under another.
const activeHref = (pathname: string | null, items: NavItem[]) =>
  items
    .filter((item) => matches(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)
    .at(0)?.href;

const isAllowed = (item: NavItem, role: string | undefined) => !item.roles || item.roles.includes(role ?? "");

const DashboardSidebar = () => {
  const t = useTranslations("Account");
  const pathname = usePathname();
  const { user } = useAuth();
  // The API answers 404 while link pages are closed (production, until launch).
  const { data: platforms } = useSWR("link-platforms", getLinkPlatforms, { shouldRetryOnError: false });
  const { collapsed, toggle } = useCollapsedGroups();
  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => isAllowed(item, user?.role) && (!LINK_PAGE_HREFS.has(item.href) || platforms),
    ),
  })).filter((group) => group.items.length > 0);
  const items = groups.flatMap((group) => group.items);
  // Managing a server lives outside /account but belongs to "My servers".
  const section = /^\/servers\/\d+\/edit/.test(pathname ?? "") ? "/account/my-servers" : pathname;
  const active = activeHref(section, items);
  const current = items.find((item) => item.href === active);
  // On phones the list is folded behind one button; choosing a page closes it.
  const [isOpen, setOpen] = useState(false);

  return (
    <aside>
      <BlockButton
        variant="white"
        className="w-full lg:hidden [&_.block-btn-face]:justify-start"
        aria-expanded={isOpen}
        aria-controls="dashboard-nav"
        onClick={() => setOpen(!isOpen)}
      >
        {current && <NavIcon name={current.icon} />}
        {current ? t(`nav.${current.key}`) : t("nav.dashboard")}
        <PixelArrow name="chevron-down" className={cn("ml-auto transition-transform", isOpen && "rotate-180")} aria-hidden />
      </BlockButton>

      <nav
        id="dashboard-nav"
        aria-label={t("nav.dashboard")}
        className={cn(
          "flex-col gap-3 rounded-lg border border-line bg-tile p-3 max-lg:mt-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto",
          isOpen ? "flex" : "hidden"
        )}
      >
        {groups.map((group) => {
          const open = !collapsed.includes(group.key);
          const holdsActive = group.items.some((item) => item.href === active);
          return (
            <div key={group.key} className="flex flex-col gap-0.5">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => toggle(group.key)}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-sm font-bold text-ink-muted hover:text-ink",
                  !open && holdsActive && "text-ink underline underline-offset-4"
                )}
              >
                {t(`nav.groups.${group.key}`)}
                <PixelArrow name="chevron-down" className={cn("transition-transform", !open && "-rotate-90")} aria-hidden />
              </button>
              {open &&
                group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.href === active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="flex min-h-10 items-center gap-2.5 rounded-md px-2 py-1 text-sm font-semibold leading-tight hover:bg-panel aria-[current=page]:bg-sky aria-[current=page]:font-bold"
                  >
                    <NavIcon name={item.icon} />
                    {t(`nav.${item.key}`)}
                  </Link>
                ))}
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

const NavIcon = ({ name }: { name: string }) => (
  <Image src={`/images/icons/${name}.webp`} alt="" width={24} height={24} className="size-6 shrink-0" />
);

export default DashboardSidebar;
