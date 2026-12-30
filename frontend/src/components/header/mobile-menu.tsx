"use client";

import { BlockButton } from "@/components/ui/block-button";
import { Link, usePathname } from "@/i18n/navigation";
import type { User } from "@/types/auth";
import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { AccountLinks, closeOnLink, focusClass, isActivePath, MenuIdentity, MenuLink, MenuPreferences, SignOutButton } from "./menu";
import { cn } from "@/lib/utils";
import type { NavLink } from "./nav-links";

const sheetLinkClass = "gap-2.5 pr-1 pl-3 text-[15px]";

const PixelIcon = ({ path }: Readonly<{ path: string }>) => (
  <svg viewBox="0 0 9 9" aria-hidden="true" shapeRendering="crispEdges" className="size-[22px] fill-current">
    <path d={path} />
  </svg>
);

const OPEN_ICON = "M0 0h9v2H0zM0 3.5h9v2H0zM0 7h9v2H0z";
const CLOSE_ICON = "M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z";

interface MobileMenuProps {
  links: NavLink[];
  user: User | null;
  linkPages: boolean;
  onSignOut: () => void;
}

export const MobileMenu = ({ links, user, linkPages, onSignOut }: Readonly<MobileMenuProps>) => {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // The sheet is only hidden by CSS on wide screens: left open, it would keep the page locked.
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        ref={triggerRef}
        aria-label={t(open ? "a11y.closeMenu" : "a11y.openMenu")}
        className={cn("pointer-events-auto -mr-3 p-3 text-ink focus-visible:-outline-offset-3 lg:hidden", focusClass)}
      >
        <PixelIcon path={open ? CLOSE_ICON : OPEN_ICON} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-x-0 top-16 bottom-0 z-50 bg-[rgb(3_14_34/0.55)] data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          // The trigger stays on screen as the close button: without this it would close, then reopen.
          onPointerDownOutside={(event) => triggerRef.current?.contains(event.target as Node) && event.preventDefault()}
          onClick={closeOnLink(close)}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain rounded-t-[14px] bg-page pb-2.5 shadow-[0_-14px_40px_rgb(3_14_34/0.35)] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none lg:hidden"
        >
          <Dialog.Title className="sr-only">{t("a11y.navigationMenu")}</Dialog.Title>
          <Dialog.Close className={cn("sr-only focus-visible:not-sr-only focus-visible:mx-3.5 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-ink", focusClass)}>{t("a11y.closeMenu")}</Dialog.Close>
          <div aria-hidden="true" className="mx-auto mt-2.5 mb-2 h-[5px] w-11 rounded-full bg-line" />
          {user && <MenuIdentity user={user} />}
          <nav aria-label={t("a11y.mainNav")} className="grid grid-cols-2">
            {links.map((link) => (
              <MenuLink
                key={link.href}
                href={link.href}
                icon={link.icon}
                label={t(`nav.${link.key}`)}
                active={isActivePath(pathname, link.href, link.prefixes)}
                className={sheetLinkClass}
              />
            ))}
            {user && <AccountLinks linkPages={linkPages} className={sheetLinkClass} />}
          </nav>
          <div className="space-y-2 px-3.5 py-3">
            <BlockButton asChild className="w-full">
              <Link href="/account/add-server">{t("actions.addServer")}</Link>
            </BlockButton>
            {!user && (
              <div className="grid grid-cols-2 gap-2">
                <BlockButton asChild variant="stone">
                  <Link href="/login">{t("actions.signIn")}</Link>
                </BlockButton>
                <BlockButton asChild variant="stone">
                  <Link href="/sign-up">{t("actions.signUp")}</Link>
                </BlockButton>
              </div>
            )}
          </div>
          <div className="border-t border-line py-1.5">
            <MenuPreferences />
          </div>
          {user && (
            <div className="border-t border-line pt-1.5">
              <SignOutButton
                onClick={() => {
                  close();
                  onSignOut();
                }}
              />
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
