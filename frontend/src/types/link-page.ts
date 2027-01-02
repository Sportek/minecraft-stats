import type { Server, ServerType } from "./server";

export interface LinkPlatform {
  id: number;
  name: string;
  iconUrl: string | null;
  color: string;
}

export interface LinkItem {
  id: number;
  label: string | null;
  url: string;
  platform: LinkPlatform | null;
}

export interface LinkServer {
  id: number;
  name: string;
  address: string;
  port: number;
  type: ServerType;
  imageUrl: string | null;
  lastPlayerCount: number | null;
  lastStatsAt: string | null;
}

export interface YoutubeVideo {
  id: string;
  title: string;
  url: string;
  publishedAt: string;
  views: number | null;
}

export interface YoutubeChannel {
  channelId: string;
  name: string;
  videos: YoutubeVideo[];
}

export interface TwitchChannel {
  login: string;
  name: string;
  avatarUrl: string | null;
  /** `false` when Twitch could not be asked: nothing is known about the stream. */
  available: boolean;
  stream: { title: string; game: string; viewers: number; startedAt: string; thumbnailUrl: string } | null;
  lastVideo: {
    title: string;
    url: string;
    publishedAt: string;
    duration: string;
    thumbnailUrl: string | null;
  } | null;
}

export interface LinkBlock {
  id: number;
  type: "section" | "link" | "card" | "server" | "icons" | "youtube" | "twitch";
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  server: LinkServer | null;
  youtube: YoutubeChannel | null;
  twitch: TwitchChannel | null;
  highlighted: boolean;
  latestOnly: boolean;
  compact: boolean;
  badge: string | null;
  items: LinkItem[];
}

export interface LinkPlatformType extends LinkPlatform {
  group: "video" | "social" | "other";
  domains: string[];
  urlExample: string | null;
  position: number;
  enabled: boolean;
}

export interface OwnedLinkBlock extends LinkBlock {
  visible: boolean;
  serverId: number | null;
}

export interface OwnedLinkPage extends Omit<LinkPage, "blocks"> {
  id: number;
  previousHandles: string[];
  listedInDirectory: boolean;
  publishedAt: string | null;
  suspendedAt: string | null;
  blocks: OwnedLinkBlock[];
}

export interface LinkPage {
  handle: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  locale: string;
  theme: "auto" | "light" | "dark";
  accentColor: string | null;
  indexable?: boolean;
  createdAt: string;
  updatedAt: string;
  blocks: LinkBlock[];
}

export interface Creator {
  handle: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  locale: string;
  listed: boolean;
  updatedAt: string;
  platforms: LinkPlatform[];
  /** The first public server shown on the page. */
  server: Pick<Server, "id" | "name" | "imageUrl"> | null;
}

export interface FeaturedCreator extends Creator {
  links: Pick<LinkItem, "id" | "label" | "url" | "platform">[];
}

export interface LinkCounts {
  views: number;
  clicks: number;
}

export interface LinkStats {
  totals: LinkCounts;
  previous: LinkCounts | null;
  series: (LinkCounts & { date: string })[];
  sources: (LinkCounts & { value: string })[];
  countries: (LinkCounts & { value: string })[];
  devices: (LinkCounts & { value: string })[];
  links: { blockId: number; itemId: number | null; label: string; context: string | null; clicks: number }[];
}

export interface ReportedLinkPage {
  id: number;
  handle: string;
  displayName: string;
  bio: string | null;
  owner: { id: number; username: string };
  suspendedAt: string | null;
  links: string[];
  reports: {
    id: number;
    reason: "phishing" | "impersonation" | "inappropriate_content" | "other" | "unsafe_link";
    details: string | null;
    createdAt: string;
  }[];
}

export interface FeaturedLinkPage {
  id: number;
  handle: string;
  displayName: string;
  featuredAt: string;
  indexable: boolean;
}
