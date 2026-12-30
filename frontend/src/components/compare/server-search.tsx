"use client";

import ServerImage from "@/components/serveur/card/server-image";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/http/client";
import type { RankingResponse } from "@/http/rankings";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

export interface PickedServer {
  id: number;
  name: string;
}

interface ServerSearchProps {
  label: string;
  onPick: (server: PickedServer) => void;
  /** Servers already in the comparison. */
  excludedIds: number[];
  /** Name shown once a server is picked. */
  picked?: string;
  autoFocus?: boolean;
  className?: string;
}

export function ServerSearch({ label, onPick, excludedIds, picked, autoFocus, className }: Readonly<ServerSearchProps>) {
  const t = useTranslations("Compare.search");
  const [draft, setDraft] = useState<string | null>(null);
  const search = useDebounce(draft?.trim() ?? "", 300);
  const { data } = useSWR(
    search.length > 1 ? ["server-search", search] : null,
    () => apiFetch<RankingResponse>(`/servers/paginate?${new URLSearchParams({ search, limit: "8" })}`),
    { keepPreviousData: true }
  );
  const results = data?.data.filter(({ server }) => !excludedIds.includes(server.id)) ?? [];

  return (
    <Command shouldFilter={false} label={label} className={cn("h-auto rounded-md border-2 border-navy bg-tile text-ink", className)}>
      <CommandInput
        value={draft ?? picked ?? ""}
        onValueChange={setDraft}
        placeholder={label}
        autoFocus={autoFocus}
        className="h-11"
      />
      {draft !== null && search.length > 1 && (
        <CommandList>
          {data && results.length === 0 && <p className="px-3 py-3 text-sm text-ink-muted">{t("none")}</p>}
          {results.map(({ server }) => (
            <CommandItem
              key={server.id}
              value={String(server.id)}
              onSelect={() => {
                setDraft(null);
                onPick({ id: server.id, name: server.name });
              }}
              className="cursor-pointer gap-2 py-2"
            >
              <ServerImage imageUrl={server.imageUrl} name={server.name} className="size-7 rounded-sm" />
              <span className="truncate font-semibold">{server.name}</span>
            </CommandItem>
          ))}
        </CommandList>
      )}
    </Command>
  );
}
