"use client";

import { getBaseUrl } from "@/app/_cheatcode";
import { useEffect } from "react";

const VISIBLE_DELAY_MS = 1000;

type LinkEvent = { type: "view" } | { type: "click"; blockId: string; itemId?: string };

function send(handle: string, event: LinkEvent) {
  const src = new URLSearchParams(window.location.search).get("src");
  // Form-encoded without credentials: no CORS preflight, so the request survives the navigation.
  fetch(`${getBaseUrl()}/link-pages/${handle}/events`, {
    method: "POST",
    body: new URLSearchParams({ ...event, ...(src && { src: src.slice(0, 200) }) }),
    credentials: "omit",
    keepalive: true,
  }).catch(() => {});
}

export function LinkTracker({ handle }: Readonly<{ handle: string }>) {
  useEffect(() => {
    let timer: number | undefined;
    const countView = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = window.setTimeout(() => {
        send(handle, { type: "view" });
        document.removeEventListener("visibilitychange", countView);
      }, VISIBLE_DELAY_MS);
    };

    const countClick = (event: MouseEvent) => {
      if (event.type === "auxclick" && event.button !== 1) return;
      const target = (event.target as Element).closest("a, button");
      const blockId = target?.closest<HTMLElement>("[data-block]")?.dataset.block;
      if (!target || !blockId) return;
      const itemId = target.closest<HTMLElement>("[data-item]")?.dataset.item;
      send(handle, { type: "click", blockId, ...(itemId && { itemId }) });
    };

    countView();
    document.addEventListener("visibilitychange", countView);
    document.addEventListener("click", countClick);
    document.addEventListener("auxclick", countClick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", countView);
      document.removeEventListener("click", countClick);
      document.removeEventListener("auxclick", countClick);
    };
  }, [handle]);

  return null;
}
