import type {
  LinkBlock,
  LinkPlatformType,
  LinkServer,
  OwnedLinkBlock,
  TwitchChannel,
  YoutubeChannel,
} from "@/types/link-page";

export type BlockType = LinkBlock["type"];

export const MAX_BLOCKS = 50;

export const ITEM_LIMITS: Record<BlockType, number> = {
  section: 0,
  link: 1,
  card: 4,
  server: 0,
  icons: 10,
  youtube: 1,
  twitch: 1,
};

export const COMPACTABLE_TYPES: BlockType[] = ["link", "server", "youtube", "twitch"];

export interface DraftItem {
  key: string;
  id?: number;
  platformId: number | null;
  label: string;
  url: string;
}

export interface DraftBlock {
  key: string;
  id?: number;
  type: BlockType;
  title: string;
  description: string;
  imageUrl: string | null;
  serverId: number | null;
  server: LinkServer | null;
  youtube: YoutubeChannel | null;
  twitch: TwitchChannel | null;
  visible: boolean;
  highlighted: boolean;
  latestOnly: boolean;
  compact: boolean;
  badge: string;
  items: DraftItem[];
}

export type BlockPayload = ReturnType<typeof toPayload>[number];

export function newItem(platformId: number | null = null, url = ""): DraftItem {
  return { key: crypto.randomUUID(), platformId, label: "", url };
}

export function newBlock(type: BlockType, items: DraftItem[] = []): DraftBlock {
  return {
    key: crypto.randomUUID(),
    type,
    title: "",
    description: "",
    imageUrl: null,
    serverId: null,
    server: null,
    youtube: null,
    twitch: null,
    visible: true,
    highlighted: false,
    latestOnly: false,
    compact: false,
    badge: "",
    items,
  };
}

export const isBlankItem = (item: DraftItem) => !item.url.trim() || item.url.trim() === "mailto:";

const filledItems = (items: DraftItem[]) => items.filter((item) => !isBlankItem(item));

export function toDraft(block: OwnedLinkBlock): DraftBlock {
  return {
    key: String(block.id),
    id: block.id,
    type: block.type,
    title: block.title ?? "",
    description: block.description ?? "",
    imageUrl: block.imageUrl,
    serverId: block.serverId,
    server: block.server,
    youtube: block.youtube,
    twitch: block.twitch,
    visible: block.visible,
    highlighted: block.highlighted,
    latestOnly: block.latestOnly,
    compact: block.compact,
    badge: block.badge ?? "",
    items: block.items.map((item) => ({
      key: String(item.id),
      id: item.id,
      platformId: item.platform?.id ?? null,
      label: item.label ?? "",
      url: item.url,
    })),
  };
}

export function toPayload(blocks: DraftBlock[]) {
  return blocks.map((block) => ({
    id: block.id,
    type: block.type,
    title: block.title.trim() || null,
    description: block.description.trim() || null,
    imageUrl: block.imageUrl,
    serverId: block.serverId,
    visible: block.visible,
    highlighted: block.highlighted,
    latestOnly: block.latestOnly,
    compact: block.compact,
    badge: block.badge.trim() || null,
    items: filledItems(block.items).map((item) => ({
      id: item.id,
      platformId: item.platformId,
      label: item.label.trim() || null,
      url: blockUrl(block.type, item.url),
    })),
  }));
}

export function toPreviewBlock(draft: DraftBlock, platforms: LinkPlatformType[]): LinkBlock {
  return {
    id: draft.id ?? 0,
    type: draft.type,
    title: draft.title.trim() || null,
    description: draft.description.trim() || null,
    imageUrl: draft.imageUrl,
    server: draft.server,
    youtube: draft.youtube,
    twitch: draft.twitch,
    highlighted: draft.highlighted,
    latestOnly: draft.latestOnly,
    compact: draft.compact,
    badge: draft.badge.trim() || null,
    items: filledItems(draft.items).map((item, index) => ({
      id: item.id ?? -index - 1,
      label: item.label.trim() || null,
      url: blockUrl(draft.type, item.url),
      platform: platforms.find((platform) => platform.id === item.platformId) ?? null,
    })),
  };
}

// A Twitch block also takes the bare username.
export function blockUrl(type: BlockType, raw: string): string {
  const username = type === "twitch" ? /^@?(\w{3,25})$/.exec(raw.trim())?.[1] : null;
  return username ? `https://www.twitch.tv/${username}` : normalizeUrl(raw);
}

export function normalizeUrl(raw: string): string {
  const url = raw.trim();
  if (/^@[^\s/@]+$/.test(url)) return `https://www.youtube.com/${url}`;
  if (!url || /^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
  if (/^[^\s/@]+@[^\s/@]+\.[a-z]{2,}$/i.test(url)) return `mailto:${url}`;
  return `https://${url}`;
}

export function detectPlatform(raw: string, platforms: LinkPlatformType[]): LinkPlatformType | null {
  const normalized = normalizeUrl(raw);
  if (!normalized.startsWith("https:") || !URL.canParse(normalized)) return null;
  const url = new URL(normalized);
  const matches = (domain: string) => url.hostname === domain || url.hostname.endsWith(`.${domain}`);
  return platforms.find((platform) => platform.domains.some(matches)) ?? null;
}

export function errorBlockIndex(field: string | undefined): number | null {
  const match = /^blocks\.(\d+)/.exec(field ?? "");
  return match ? Number(match[1]) : null;
}
