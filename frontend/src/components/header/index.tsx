"use client";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { getClientBackendUrl, resolveAssetUrl } from "@/lib/domain";
import { Icon } from "@iconify/react";
import { X } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import BrandLogo from "../brand-logo";
import { LanguageSwitcher } from "../language-switcher";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import RestrictedWidthLayout from "../restricted-width-layout";
import { ModeToggle } from "../dark-mode/toggle";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { letterTileGradient } from "../ui/letter-tile";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const NAV_LINKS = [
  { href: "/", key: "servers", icon: "material-symbols:list", matchPrefixes: ["/servers"] },
  { href: "/rankings/players", key: "rankings", icon: "material-symbols:trophy-outline", matchPrefixes: ["/rankings"] },
  { href: "/community", key: "community", icon: "material-symbols:groups-outline", matchPrefixes: ["/community"], isNew: true },
  { href: "/blog", key: "blog", icon: "material-symbols:article-outline", matchPrefixes: ["/blog"] },
] as const;

const useIsActive = () => {
  const pathname = usePathname();
  return (href: string, matchPrefixes: string[] = []) => {
    if (pathname === href) return true;
    if (href === "/" && pathname === "/") return true;
    return matchPrefixes.some((prefix) => pathname?.startsWith(prefix));
  };
};

const NewBadge = () => {
  const t = useTranslations("Header");
  return (
    <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-accent-foreground">
      {t("nav.new")}
    </span>
  );
};

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{children}</p>
);

const MobileMenuLink = ({
  href,
  icon,
  label,
  external,
  active,
  isNew,
  onClick,
}: {
  href: string;
  icon: string;
  label: string;
  external?: boolean;
  active?: boolean;
  isNew?: boolean;
  onClick: () => void;
}) => {
  const className = cn(
    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
    active ? "bg-accent/10 text-accent" : "text-foreground hover:bg-secondary"
  );

  const content = (
    <>
      <Icon icon={icon} className="h-5 w-5 shrink-0" />
      <span className="flex-1">{label}</span>
      {isNew && <NewBadge />}
      {external && <Icon icon="material-symbols:open-in-new" className="h-3.5 w-3.5 opacity-60" />}
    </>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} onClick={onClick} aria-current={active ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
};

const Header = () => {
  const t = useTranslations("Header");
  const { user, logout } = useAuth();
  const router = useRouter();
  const isActive = useIsActive();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const backendUrl = getClientBackendUrl();
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  // Scroll lock du body quand le drawer mobile est ouvert
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isMobileMenuOpen) {
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previousOverflow;
      };
    }
  }, [isMobileMenuOpen]);

  // Échappe pour fermer
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileMenu();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isMobileMenuOpen]);

  const displayUserMenu = () => (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("a11y.userMenu")}
        className="rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Avatar className="h-9 w-9">
          <AvatarImage src={resolveAssetUrl(user?.avatarUrl)} alt={user?.username ?? t("a11y.userAvatar")} />
          <AvatarFallback
            className="text-white text-sm"
            style={{ background: letterTileGradient(user?.username ?? "") }}
          >
            {user?.username?.[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-semibold text-sm">
          <div className="flex items-center gap-2">
            <Icon icon="material-symbols:person" className="w-4 h-4" />
            {user?.username.toUpperCase()}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/account/my-servers")}>
          <Icon icon="material-symbols:dashboard-outline" className="mr-2 h-4 w-4" />
          {t("actions.dashboard")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
          <Icon icon="material-symbols:logout" className="mr-2 h-4 w-4" />
          {t("actions.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/75">
        <RestrictedWidthLayout className="flex h-16 items-center justify-between gap-4">
          {/* Left: brand + nav */}
          <div className="flex items-center gap-8">
            <BrandLogo />
            <nav aria-label={t("a11y.mainNav")} className="hidden lg:flex items-center gap-6">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href, [...link.matchPrefixes]);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-sm font-medium transition-colors",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {t(`nav.${link.key}`)}
                    {"isNew" in link && <NewBadge />}
                  </Link>
                );
              })}
              <a
                href={`${backendUrl}/docs`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {t("nav.api")}
                <Icon icon="material-symbols:open-in-new" className="h-3.5 w-3.5 opacity-60" />
              </a>
            </nav>
          </div>

          {/* Right: actions (desktop) */}
          <div className="hidden lg:flex items-center gap-2">
            <LanguageSwitcher />
            <ModeToggle />
            <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
            <Link href="/account/add-server">
              <Button variant="accent" size="sm">
                <Icon icon="material-symbols:add" className="mr-1 h-4 w-4" />
                {t("actions.addServer")}
              </Button>
            </Link>
            {user?.username ? (
              displayUserMenu()
            ) : (
              <Link href="/login">
                <Button variant="outline" size="sm">
                  {t("actions.signIn")}
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label={isMobileMenuOpen ? t("a11y.closeMenu") : t("a11y.openMenu")}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-drawer"
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md text-foreground hover:bg-secondary transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          >
            <Icon icon="material-symbols:menu" className="h-6 w-6" />
          </button>
        </RestrictedWidthLayout>
      </header>

      {/* Mobile drawer — slide from right */}
      <div
        className={cn(
          "fixed inset-0 z-60 lg:hidden",
          isMobileMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
        aria-hidden={!isMobileMenuOpen}
        // `inert` removes the hidden drawer's buttons/links from the tab order and
        // a11y tree (aria-hidden alone leaves focusable descendants reachable).
        inert={!isMobileMenuOpen}
      >
        {/* Backdrop */}
        <div
          className={cn(
            "absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300",
            isMobileMenuOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={closeMobileMenu}
        />

        {/* Drawer panel */}
        <aside
          id="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={t("a11y.navigationMenu")}
          className={cn(
            "absolute inset-y-0 right-0 flex w-[85%] max-w-sm flex-col bg-background shadow-2xl transition-transform duration-300 ease-out",
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {/* Drawer header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-secondary/40 px-4">
            <BrandLogo onClick={closeMobileMenu} />
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label={t("a11y.closeMenu")}
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-4 py-5">
            {/* Primary CTA */}
            <Link href="/account/add-server" className="block" onClick={closeMobileMenu}>
              <Button variant="accent" size="lg" className="w-full">
                <Icon icon="material-symbols:add" className="mr-2 h-5 w-5" />
                {t("actions.addYourServer")}
              </Button>
            </Link>

            {/* Navigation */}
            <section className="mt-6 space-y-2">
              <SectionLabel>{t("mobile.navigation")}</SectionLabel>
              <div className="space-y-1">
                {NAV_LINKS.map((link) => (
                  <MobileMenuLink
                    key={link.href}
                    href={link.href}
                    icon={link.icon}
                    label={t(`nav.${link.key}`)}
                    active={isActive(link.href, [...link.matchPrefixes])}
                    isNew={"isNew" in link}
                    onClick={closeMobileMenu}
                  />
                ))}
                <MobileMenuLink
                  href={`${backendUrl}/docs`}
                  icon="material-symbols:api"
                  label={t("mobile.apiDocs")}
                  external
                  onClick={closeMobileMenu}
                />
              </div>
            </section>

            {/* Account */}
            <section className="mt-6 space-y-2">
              <SectionLabel>{t("mobile.account")}</SectionLabel>

              {user?.username ? (
                <div className="space-y-1">
                  {/* User card */}
                  <div className="mb-2 flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={resolveAssetUrl(user.avatarUrl)} alt={user.username} />
                      <AvatarFallback
                        className="text-white text-sm"
                        style={{ background: letterTileGradient(user.username) }}
                      >
                        {user.username[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{user.username}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.role ?? t("mobile.connected")}</p>
                    </div>
                  </div>

                  {/* Un seul point d'entrée : le dashboard fournit sa propre nav
                      (Profile, My Servers, Add Server, Articles, Users, Ads) via
                      la barre d'onglets responsive de DashboardSidebar. */}
                  <MobileMenuLink
                    href="/account/my-servers"
                    icon="material-symbols:dashboard-outline"
                    label={t("actions.dashboard")}
                    active={isActive("/account", ["/account", "/admin"])}
                    onClick={closeMobileMenu}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      closeMobileMenu();
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <Icon icon="material-symbols:logout" className="h-5 w-5" />
                    {t("actions.signOut")}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Link href="/login" className="block" onClick={closeMobileMenu}>
                    <Button variant="outline" size="sm" className="w-full">
                      {t("actions.signIn")}
                    </Button>
                  </Link>
                  <Link href="/sign-up" className="block" onClick={closeMobileMenu}>
                    <Button variant="ghost" size="sm" className="w-full">
                      {t("actions.createAccount")}
                    </Button>
                  </Link>
                </div>
              )}
            </section>
          </div>

          {/* Drawer footer — language + theme toggles */}
          <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-3">
            <span className="text-xs font-medium text-muted-foreground">{t("mobile.theme")}</span>
            <div className="flex items-center gap-1">
              <LanguageSwitcher />
              <ModeToggle />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default Header;
