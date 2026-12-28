"use client";

import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { searchServers } from "@/http/link-editor";
import type { LinkServer } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

export function ServerPicker({
  selected,
  onSelect,
}: Readonly<{ selected: LinkServer | null; onSelect: (server: LinkServer) => void }>) {
  const t = useTranslations("LinkEditor.form");
  const [query, setQuery] = useState("");
  const search = useDebounce(query.trim(), 300);
  const { data } = useSWR(search.length > 1 ? ["server-search", search] : null, () => searchServers(search), {
    keepPreviousData: true,
  });

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="server-search" className="text-sm font-medium">
        {t("server")}
      </label>
      {selected && (
        <p className="rounded-md border border-accent bg-accent/10 px-3 py-2 text-sm">
          <span className="font-semibold">{selected.name}</span>{" "}
          <span className="text-muted-foreground">{selected.address}</span>
        </p>
      )}
      <Input
        id="server-search"
        type="search"
        value={query}
        placeholder={t("serverSearch")}
        onChange={(event) => setQuery(event.target.value)}
      />
      {search.length > 1 && data && (
        <ul className="max-h-44 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {data.data.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">{t("noServer")}</li>}
          {data.data.map(({ server }) => (
            <li key={server.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-secondary"
                onClick={() => {
                  const { id, name, address, port, type, imageUrl, lastPlayerCount, lastStatsAt } = server;
                  const stats = lastStatsAt ? String(lastStatsAt) : null;
                  onSelect({ id, name, address, port, type, imageUrl, lastPlayerCount, lastStatsAt: stats });
                  setQuery("");
                }}
              >
                <span className="font-medium">{server.name}</span>{" "}
                <span className="text-muted-foreground">{server.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
