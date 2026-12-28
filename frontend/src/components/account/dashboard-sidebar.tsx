"use client";

import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { getLinkPlatforms } from "@/http/link-editor";
import useSWR from "swr";

interface NavItem {
  href: string;
  key: string;
  icon: string;
}

const BASE_ITEMS: NavItem[] = [
  {
    href: "/account/settings",
    key: "profile",
    icon: "material-symbols:person-outline",
  },
  { href: "/account/my-servers", key: "myServers", icon: "mynaui:servers" },
  {
    href: "/account/add-server",
    key: "addServer",
    icon: "material-symbols:add-rounded",
  },
  {
    href: "/account/links",
    key: "linkPage",
    icon: "material-symbols:link-rounded",
  },
  {
    href: "/account/links/stats",
    key: "linkStats",
    icon: "material-symbols:monitoring",
  },
  {
    href: "/account/api-tokens",
    key: "apiTokens",
    icon: "material-symbols:key-outline",
  },
];

const WRITER_ITEMS: NavItem[] = [
  {
    href: "/admin/posts",
    key: "articles",
    icon: "material-symbols:article-outline",
  },
];

const MODERATION_ITEMS: NavItem[] = [
  {
    href: "/admin/servers-pending",
    key: "serversPending",
    icon: "material-symbols:fact-check-outline",
  },
  {
    href: "/admin/ownership-claims",
    key: "ownershipClaims",
    icon: "material-symbols:verified-user-outline",
  },
  {
    href: "/admin/link-pages",
    key: "linkPages",
    icon: "material-symbols:flag-outline",
  },
];

const ADMIN_ITEMS: NavItem[] = [
  {
    href: "/admin/analytics",
    key: "analytics",
    icon: "material-symbols:bar-chart-4-bars",
  },
  {
    href: "/admin/users",
    key: "users",
    icon: "material-symbols:group-outline",
  },
  {
    href: "/admin/boost-reports",
    key: "boostReports",
    icon: "material-symbols:release-alert-outline",
  },
  {
    href: "/admin/vote-reports",
    key: "voteReports",
    icon: "material-symbols:how-to-vote-outline",
  },
  ...MODERATION_ITEMS,
  {
    href: "/admin/advertisements",
    key: "advertisements",
    icon: "material-symbols:ad-group-outline",
  },
  {
    href: "/admin/link-platforms",
    key: "linkPlatforms",
    icon: "material-symbols:category-outline",
  },
  {
    href: "/admin/webhooks",
    key: "webhooks",
    icon: "material-symbols:webhook",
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

const buildItems = (role: string | undefined): NavItem[] => {
  if (role === "admin") return [...BASE_ITEMS, ...WRITER_ITEMS, ...ADMIN_ITEMS];
  if (role === "writer") return [...BASE_ITEMS, ...WRITER_ITEMS];
  if (role === "support") return [...BASE_ITEMS, ...MODERATION_ITEMS];
  return BASE_ITEMS;
};

const DashboardSidebar = () => {
  const t = useTranslations("Account");
  const pathname = usePathname();
  const { user } = useAuth();
  // The API answers 404 while link pages are closed (production, until launch).
  const { data: platforms } = useSWR("link-platforms", getLinkPlatforms, { shouldRetryOnError: false });
  const items = buildItems(user?.role).filter((item) => !LINK_PAGE_HREFS.has(item.href) || platforms);
  const active = activeHref(pathname, items);

  return (
    <>
      {/* Mobile / tablette : la sidebar desktop est cachée, donc la nav du
          dashboard passe par cette barre d'onglets horizontale scrollable. */}
      <nav className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const current = item.href === active;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
                current
                  ? "border-accent/30 bg-accent/10 font-semibold text-accent"
                  : "border-border bg-card font-medium text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icon icon={item.icon} className="h-4 w-4 shrink-0" />
              {t(`nav.${item.key}`)}
            </Link>
          );
        })}
      </nav>

      {/* Desktop : sidebar verticale sticky */}
      <aside className="hidden lg:block">
        <nav className="sticky top-20 flex flex-col gap-0.5 rounded-xl border border-border bg-card p-3 shadow-xs">
          <p className="px-2 pb-2 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
            {t("nav.dashboard")}
          </p>
          {items.map((item) => {
            const current = item.href === active;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm leading-tight transition-colors",
                  current
                    ? "bg-accent/10 font-semibold text-accent"
                    : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon icon={item.icon} className="h-4 w-4 shrink-0" />
                {t(`nav.${item.key}`)}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default DashboardSidebar;
