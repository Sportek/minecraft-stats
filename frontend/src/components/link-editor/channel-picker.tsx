"use client";

import { inputClass } from "@/lib/form-classes";
import { useAuth } from "@/contexts/auth";
import { useDebounce } from "@/hooks/use-debounce";
import { findTwitchChannel, findYoutubeChannel } from "@/http/link-editor";
import { blockUrl, type DraftItem } from "@/lib/link-editor";
import type { TwitchChannel, YoutubeChannel } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import useSWR from "swr";

const SOURCES = {
  youtube: {
    find: findYoutubeChannel,
    looksComplete: (url: string) => /youtube\.com\/(@[^/]{3,}|channel\/|c\/.|user\/.)/i.test(url),
    label: "channel",
    placeholder: "channelPlaceholder",
  },
  twitch: {
    find: findTwitchChannel,
    looksComplete: (url: string) => /twitch\.tv\/\w{3,}/i.test(url),
    label: "twitchChannel",
    placeholder: "twitchChannelPlaceholder",
  },
} as const;

export function ChannelPicker<T extends YoutubeChannel | TwitchChannel>({
  source,
  item,
  channel,
  onChange,
}: Readonly<{
  source: keyof typeof SOURCES;
  item: DraftItem;
  channel: T | null;
  onChange: (item: DraftItem, channel: T | null) => void;
}>) {
  const t = useTranslations("LinkEditor.form");
  const { getToken } = useAuth();
  const [typed, setTyped] = useState(false);
  const id = useId();
  const { find, looksComplete, label, placeholder } = SOURCES[source];
  const url = useDebounce(blockUrl(source, item.url), 500);
  const { data, error, isLoading } = useSWR(
    typed && looksComplete(url) ? [`${source}-channel`, url] : null,
    () => find(url, getToken() ?? "") as Promise<T>,
    { shouldRetryOnError: false, onSuccess: (found) => onChange(item, found) },
  );

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-bold" htmlFor={id}>{t(label)}</label>
      <input
        className={inputClass}
        id={id}
        value={item.url}
        placeholder={t(placeholder)}
        onChange={(event) => {
          setTyped(true);
          const next = event.target.value;
          onChange({ ...item, url: next }, blockUrl(source, next) === url ? (data ?? null) : null);
        }}
      />
      {isLoading && <p className="text-sm text-ink-muted">{t("channelSearch")}</p>}
      {error && !channel && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error.message}
        </p>
      )}
      {channel && (
        <p className="rounded-md border border-data bg-sky px-3 py-2 text-sm font-semibold">{channel.name}</p>
      )}
      {channel && "available" in channel && !channel.available && (
        <p className="text-sm text-ink-muted">{t("twitchUnavailable")}</p>
      )}
    </div>
  );
}
