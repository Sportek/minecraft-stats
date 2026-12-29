"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth";
import { useDebounce } from "@/hooks/use-debounce";
import { findYoutubeChannel } from "@/http/link-editor";
import { normalizeUrl, type DraftItem } from "@/lib/link-editor";
import type { YoutubeChannel } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

const looksComplete = (url: string) => /youtube\.com\/(@[^/]{3,}|channel\/|c\/.|user\/.)/i.test(url);

export function ChannelPicker({
  item,
  channel,
  onChange,
}: Readonly<{
  item: DraftItem;
  channel: YoutubeChannel | null;
  onChange: (item: DraftItem, channel: YoutubeChannel | null) => void;
}>) {
  const t = useTranslations("LinkEditor.form");
  const { getToken } = useAuth();
  const [typed, setTyped] = useState(false);
  const url = useDebounce(normalizeUrl(item.url), 500);
  const { data, error, isLoading } = useSWR(
    typed && looksComplete(url) ? ["youtube-channel", url] : null,
    () => findYoutubeChannel(url, getToken() ?? ""),
    { shouldRetryOnError: false, onSuccess: (found) => onChange(item, found) },
  );

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="channel-url">{t("channel")}</Label>
      <Input
        id="channel-url"
        value={item.url}
        placeholder={t("channelPlaceholder")}
        onChange={(event) => {
          setTyped(true);
          const next = event.target.value;
          onChange({ ...item, url: next }, normalizeUrl(next) === url ? (data ?? null) : null);
        }}
      />
      {isLoading && <p className="text-sm text-muted-foreground">{t("channelSearch")}</p>}
      {error && !channel && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      {channel && (
        <p className="rounded-md border border-accent bg-accent/10 px-3 py-2 text-sm font-semibold">{channel.name}</p>
      )}
    </div>
  );
}
