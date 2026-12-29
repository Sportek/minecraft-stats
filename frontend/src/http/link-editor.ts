import type { LinkPlatformType, LinkStats, OwnedLinkPage, TwitchChannel, YoutubeChannel } from "@/types/link-page";
import type { BlockPayload } from "@/lib/link-editor";
import { apiFetch, ApiError } from "./client";
import type { RankingResponse } from "./rankings";

export interface PageSettings {
  handle?: string;
  displayName?: string;
  bio?: string | null;
  avatarUrl?: string | null;
  locale?: string;
  theme?: OwnedLinkPage["theme"];
  accentColor?: string | null;
  listedInDirectory?: boolean;
  published?: boolean;
}

export type PlatformFields = Pick<
  LinkPlatformType,
  "name" | "color" | "group" | "domains" | "urlExample" | "position" | "enabled"
>;

export interface HandleCheck {
  handle: string;
  available: boolean;
  reason: "invalid" | "reserved" | "taken" | null;
}

export const getMyLinkPage = (token: string) =>
  apiFetch<OwnedLinkPage>("/account/link-page", { token, cache: "no-store" }).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });

export const getMyLinkStats = (days: number, token: string) =>
  apiFetch<LinkStats>(`/account/link-page/stats?days=${days}`, { token, cache: "no-store" });

export const createMyLinkPage = (
  data: { handle: string; displayName: string; locale: string },
  token: string,
) => apiFetch<OwnedLinkPage>("/account/link-page", { method: "POST", token, body: data });

export const updateMyLinkPage = (data: PageSettings, token: string) =>
  apiFetch<OwnedLinkPage>("/account/link-page", { method: "PATCH", token, body: data });

export const deleteMyLinkPage = (token: string) =>
  apiFetch<void>("/account/link-page", { method: "DELETE", token });

export const saveMyLinkBlocks = (blocks: BlockPayload[], token: string) =>
  apiFetch<OwnedLinkPage>("/account/link-page/blocks", { method: "PUT", token, body: { blocks } });

export const uploadLinkImage = (file: File, token: string) => {
  const form = new FormData();
  form.append("image", file);
  return apiFetch<{ url: string }>("/account/link-page/images", { method: "POST", token, body: form });
};

export const checkLinkHandle = (handle: string, token: string) =>
  apiFetch<HandleCheck>(`/link-handles/${encodeURIComponent(handle)}`, { token });

export const findYoutubeChannel = (url: string, token: string) =>
  apiFetch<YoutubeChannel>(`/account/link-page/youtube-channel?url=${encodeURIComponent(url)}`, {
    token,
    cache: "no-store",
  });

export const findTwitchChannel = (url: string, token: string) =>
  apiFetch<TwitchChannel>(`/account/link-page/twitch-channel?url=${encodeURIComponent(url)}`, {
    token,
    cache: "no-store",
  });

export const getLinkPlatforms = () => apiFetch<LinkPlatformType[]>("/link-platforms");

export const searchServers = (search: string) =>
  apiFetch<RankingResponse>(`/servers/paginate?search=${encodeURIComponent(search)}&limit=8`);

export const getAdminLinkPlatforms = (token: string) =>
  apiFetch<LinkPlatformType[]>("/admin/link-platforms", { token, cache: "no-store" });

export const createLinkPlatform = (data: PlatformFields, token: string) =>
  apiFetch<LinkPlatformType>("/admin/link-platforms", { method: "POST", token, body: data });

export const updateLinkPlatform = (id: number, data: Partial<PlatformFields>, token: string) =>
  apiFetch<LinkPlatformType>(`/admin/link-platforms/${id}`, { method: "PATCH", token, body: data });

export const uploadLinkPlatformIcon = (id: number, file: File, token: string) => {
  const form = new FormData();
  form.append("icon", file);
  return apiFetch<LinkPlatformType>(`/admin/link-platforms/${id}/icon`, {
    method: "POST",
    token,
    body: form,
  });
};

export const deleteLinkPlatform = (id: number, token: string) =>
  apiFetch<void>(`/admin/link-platforms/${id}`, { method: "DELETE", token });
