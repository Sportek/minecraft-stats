"use client";

import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth";
import { useDebounce } from "@/hooks/use-debounce";
import { checkLinkHandle } from "@/http/link-editor";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import useSWR from "swr";

export function HandleInput({
  id,
  value,
  locale,
  current,
  onChange,
}: Readonly<{
  id: string;
  value: string;
  locale: string;
  current?: string;
  onChange: (handle: string) => void;
}>) {
  const t = useTranslations("LinkEditor.handle");
  const { getToken } = useAuth();
  const wanted = useDebounce(value, 300);
  const { data } = useSWR(wanted && wanted !== current ? ["link-handle", wanted] : null, () =>
    checkLinkHandle(wanted, getToken() ?? ""),
  );
  const check = data?.handle === value ? data : null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex h-12 items-center rounded-md border-2 border-navy bg-tile pl-3 text-sm focus-within:ring-2 focus-within:ring-(--block-focus) dark:border-[#41588a]">
        <span className="shrink-0 whitespace-nowrap text-ink-muted">
          {linkPageShareUrl({ handle: "", locale }).replace("https://", "")}
        </span>
        <Input
          id={id}
          value={value}
          placeholder={t("placeholder")}
          maxLength={30}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
          className="min-w-0 border-0 bg-transparent pl-0 focus-visible:ring-0 focus-visible:ring-offset-0"
        />
      </div>
      {check && (
        <p role="status" className={cn("text-xs", check.available ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400")}>
          {t(check.reason ?? "available")}
        </p>
      )}
    </div>
  );
}
