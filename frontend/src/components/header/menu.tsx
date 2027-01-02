"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LanguageFlag } from "@/components/ui/language-flag";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import Image from "next/image";
import { useTransition } from "react";

const THEMES = ["light", "dark", "system"] as const;

export const focusClass = "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-data";

const menuItemClass =
  "flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left text-base font-semibold tracking-[-0.01em] text-ink hover:bg-panel aria-[current=page]:bg-panel focus-visible:-outline-offset-3";

export const isActivePath = (pathname: string, href: string, prefixes: string[] = []) =>
  pathname === href || prefixes.some((prefix) => pathname.startsWith(prefix));

export const MenuIcon = ({ name, className }: Readonly<{ name: string; className?: string }>) => (
  <Image src={`/images/icons/${name}.webp`} alt="" width={28} height={28} className={cn("size-7 shrink-0", className)} />
);

interface MenuLinkProps {
  href: string;
  icon: string;
  label: string;
  active?: boolean;
  className?: string;
}

export const MenuLink = ({ href, icon, label, active, className }: Readonly<MenuLinkProps>) => (
  <Link href={href} aria-current={active ? "page" : undefined} className={cn(menuItemClass, focusClass, className)}>
    <MenuIcon name={icon} />
    <span className="min-w-0">{label}</span>
  </Link>
);

export const UserAvatar = ({ user, className }: Readonly<{ user: User; className?: string }>) => (
  <Avatar className={cn("size-9 rounded-[7px]", className)}>
    <AvatarImage src={resolveAssetUrl(user.avatarUrl)} alt="" className="object-cover" />
    <AvatarFallback className="rounded-none bg-transparent">
      <MenuIcon name="profile" className="size-full" />
    </AvatarFallback>
  </Avatar>
);

export const MenuIdentity = ({ user }: Readonly<{ user: User }>) => (
  <div className="flex items-center gap-3 px-3.5 py-3">
    <UserAvatar user={user} />
    <span className="min-w-0 truncate text-[17px] font-bold tracking-tight text-ink">{user.username}</span>
  </div>
);

export const closeOnLink = (close: () => void) => (event: React.MouseEvent) => {
  if ((event.target as HTMLElement).closest("a")) close();
};

export const AccountLinks = ({ linkPages, className }: Readonly<{ linkPages: boolean; className?: string }>) => {
  const t = useTranslations("Header.menu");
  const pathname = usePathname();
  const links = [
    { href: "/account/my-servers", key: "myServers", icon: "tracked-servers" },
    ...(linkPages ? [{ href: "/account/links", key: "linkPage", icon: "links" }] : []),
    { href: "/account/settings", key: "settings", icon: "settings" },
  ];

  return links.map((link) => (
    <MenuLink
      key={link.href}
      href={link.href}
      icon={link.icon}
      label={t(link.key)}
      active={isActivePath(pathname, link.href, [link.href])}
      className={className}
    />
  ));
};

interface PreferenceRowProps<T extends string> {
  label: string;
  value: string | undefined;
  options: readonly { value: T; name?: string; content: React.ReactNode }[];
  onSelect: (value: T) => void;
  pressedClass: string;
}

function PreferenceRow<T extends string>({ label, value, options, onSelect, pressedClass }: Readonly<PreferenceRowProps<T>>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 text-[14.5px] font-medium text-ink-muted">
      <span>{label}</span>
      <div role="group" aria-label={label} className="flex overflow-hidden rounded-md border border-line bg-tile">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={option.name}
            title={option.name}
            aria-pressed={value === option.value}
            onClick={() => onSelect(option.value)}
            className={cn(
              "grid min-h-9 place-items-center border-line px-2.5 text-[13.5px] font-semibold text-ink not-first:border-l focus-visible:-outline-offset-3",
              focusClass,
              value === option.value && pressedClass
            )}
          >
            {option.content}
          </button>
        ))}
      </div>
    </div>
  );
}

export const MenuPreferences = () => {
  const t = useTranslations("Header.preferences");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { theme, setTheme } = useTheme();

  // Each domain serves every locale, so switching only changes the path prefix.
  const switchLocale = (next: Locale) => {
    if (isPending) return;
    startTransition(() => router.replace(pathname, { locale: next }));
  };

  return (
    <div>
      <PreferenceRow
        label={t("language")}
        value={locale}
        options={routing.locales.map((code) => ({
          value: code,
          name: tCommon(`languageName.${code}`),
          content: <LanguageFlag code={code} />,
        }))}
        onSelect={switchLocale}
        pressedClass="bg-sky shadow-[inset_0_-3px_0_var(--data)]"
      />
      <PreferenceRow
        label={t("theme")}
        value={theme}
        options={THEMES.map((value) => ({ value, content: t(value) }))}
        onSelect={setTheme}
        pressedClass="bg-(--block-blue) text-white"
      />
    </div>
  );
};

export const SignOutButton = ({ onClick }: Readonly<{ onClick: () => void }>) => {
  const t = useTranslations("Header");

  return (
    <button type="button" onClick={onClick} className={cn(menuItemClass, focusClass)}>
      <MenuIcon name="logout" />
      {t("actions.signOut")}
    </button>
  );
};
