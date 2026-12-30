"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { AccountLinks, closeOnLink, focusClass, MenuIcon, MenuIdentity, MenuPreferences, SignOutButton, UserAvatar } from "./menu";

interface AccountMenuProps {
  user: User | null;
  linkPages: boolean;
  onSignOut: () => void;
}

export const AccountMenu = ({ user, linkPages, onSignOut }: Readonly<AccountMenuProps>) => {
  const t = useTranslations("Header");
  const [open, setOpen] = useState(false);
  const label = t(user ? "a11y.accountMenu" : "a11y.preferences");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={label}
        className={cn("rounded-[7px] p-[5px] hover:bg-panel hover:ring-1 hover:ring-line aria-expanded:bg-panel aria-expanded:ring-1 aria-expanded:ring-line", focusClass)}
      >
        {user ? <UserAvatar user={user} /> : <MenuIcon name="settings" className="size-9" />}
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        align="end"
        sideOffset={8}
        className="max-h-(--radix-popover-content-available-height) w-[300px] divide-y divide-line overflow-y-auto rounded-lg border-line bg-page p-0 py-1.5 shadow-[0_18px_44px_rgb(3_14_34/0.28)]"
        onClick={closeOnLink(() => setOpen(false))}
      >
        {user && <MenuIdentity user={user} />}
        {user && (
          <nav aria-label={label} className="py-1.5">
            <AccountLinks linkPages={linkPages} className="min-h-[42px] text-[15px] [&_img]:size-6" />
          </nav>
        )}
        <div className="py-1.5">
          <MenuPreferences />
        </div>
        {user && (
          <div className="pt-1.5">
            <SignOutButton
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
