"use client";

import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { Icon } from "@iconify/react/dist/iconify.js";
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
    key: "account",
    items: [
      { href: "/account/settings", key: "profile", icon: "material-symbols:person-outline" },
      { href: "/account/api-tokens", key: "apiTokens", icon: "material-symbols:key-outline" },
    ],
  },
  {
    key: "servers",
    items: [
      { href: "/account/my-servers", key: "myServers", icon: "mynaui:servers" },
      { href: "/account/add-server", key: "addServer", icon: "material-symbols:add-rounded" },
    ],
  },
  {
    key: "links",
    items: [
      { href: "/account/links", key: "linkPage", icon: "material-symbols:link-rounded" },
      { href: "/account/links/stats", key: "linkStats", icon: "material-symbols:monitoring" },
    ],
  },
  {
    key: "moderation",
    items: [
      { href: "/admin/servers-pending", key: "serversPending", icon: "material-symbols:fact-check-outline", roles: MODERATORS },
      { href: "/admin/ownership-claims", key: "ownershipClaims", icon: "material-symbols:verified-user-outline", roles: MODERATORS },
      { href: "/admin/link-pages", key: "linkPages", icon: "material-symbols:flag-outline", roles: MODERATORS },
      { href: "/admin/boost-reports", key: "boostReports", icon: "material-symbols:release-alert-outline", roles: ADMIN_ONLY },
      { href: "/admin/vote-reports", key: "voteReports", icon: "material-symbols:how-to-vote-outline", roles: ADMIN_ONLY },
    ],
  },
  {
    key: "content",
    items: [
      { href: "/admin/posts", key: "articles", icon: "material-symbols:article-outline", roles: WRITERS },
      { href: "/admin/advertisements", key: "advertisements", icon: "material-symbols:ad-group-outline", roles: ADMIN_ONLY },
    ],
  },
  {
    key: "administration",
    items: [
      { href: "/admin/analytics", key: "analytics", icon: "material-symbols:bar-chart-4-bars", roles: ADMIN_ONLY },
      { href: "/admin/users", key: "users", icon: "material-symbols:group-outline", roles: ADMIN_ONLY },
      { href: "/admin/link-platforms", key: "linkPlatforms", icon: "material-symbols:category-outline", roles: ADMIN_ONLY },
      { href: "/admin/webhooks", key: "webhooks", icon: "material-symbols:webhook", roles: ADMIN_ONLY },
    ],
  },
];

const LINK_PAGE_HREFS = new Set(["/account/links", "/account/links/stats", "/admin/link-pages", "/admin/link-platforms"]);

const GROUP_TITLE_CLASS = "text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground";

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
  const active = activeHref(pathname, groups.flatMap((group) => group.items));

  return (
    <>
      {/* Mobile / tablette : la sidebar desktop est cachée, donc la nav du
          dashboard passe par cette barre d'onglets horizontale scrollable. */}
      <nav className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((group) => (
          <div key={group.key} className="flex shrink-0 flex-col gap-1.5">
            <p className={GROUP_TITLE_CLASS}>{t(`nav.groups.${group.key}`)}</p>
            <div className="flex gap-1.5">
              {group.items.map((item) => {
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
            </div>
          </div>
        ))}
      </nav>

      {/* Desktop : sidebar verticale sticky */}
      <aside className="hidden lg:block">
        <nav className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-card p-3 shadow-xs">
          <p className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-foreground">{t("nav.dashboard")}</p>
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
                    GROUP_TITLE_CLASS,
                    "flex items-center justify-between rounded-md px-2 py-1 transition-colors hover:bg-secondary hover:text-foreground",
                    !open && holdsActive && "text-accent",
                  )}
                >
                  {t(`nav.groups.${group.key}`)}
                  <Icon
                    icon="material-symbols:keyboard-arrow-down-rounded"
                    className={cn("h-4 w-4 shrink-0 transition-transform", !open && "-rotate-90")}
                  />
                </button>
                {open &&
                  group.items.map((item) => {
                    const current = item.href === active;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex min-h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm leading-tight transition-colors",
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
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default DashboardSidebar;
