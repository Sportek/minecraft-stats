"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import BrandLogo from "../brand-logo";
import RestrictedWidthLayout from "../restricted-width-layout";
import { AccountMenu } from "./account-menu";
import { focusClass, isActivePath } from "./menu";
import { MobileMenu } from "./mobile-menu";
import { navLinks } from "./nav-links";

const textLinkClass =
  "whitespace-nowrap rounded-[5px] px-1.5 py-2 text-sm font-semibold text-ink hover:bg-panel aria-[current=page]:bg-panel xl:p-2.5 xl:text-[15px]";

const Header = ({ linkPages }: Readonly<{ linkPages: boolean }>) => {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const links = navLinks(linkPages);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-page">
      <RestrictedWidthLayout className="flex h-16 items-center justify-between gap-4 lg:h-[72px]">
        <div className="flex items-center gap-3 xl:gap-6">
          <BrandLogo />
          <nav aria-label={t("a11y.mainNav")} className="hidden gap-0.5 lg:flex xl:gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActivePath(pathname, link.href, link.prefixes) ? "page" : undefined}
                className={cn(textLinkClass, focusClass)}
              >
                {t(`nav.${link.key}`)}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2.5">
          {!user && (
            <Link href="/login" className={cn(textLinkClass, focusClass)}>
              {t("actions.signIn")}
            </Link>
          )}
          <BlockButton asChild size="sm" className="shrink-0">
            <Link href="/account/add-server">{t("actions.addServer")}</Link>
          </BlockButton>
          <AccountMenu user={user} linkPages={linkPages} onSignOut={logout} />
        </div>

        <MobileMenu links={links} user={user} linkPages={linkPages} onSignOut={logout} />
      </RestrictedWidthLayout>
    </header>
  );
};

export default Header;
