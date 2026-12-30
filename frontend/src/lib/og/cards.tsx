import { apiFetch } from "@/http/client";
import { getPostBySlug } from "@/http/post";
import { getRanking, type RankingSort } from "@/http/rankings";
import { formatGrowth } from "@/lib/format";
import { formatRankedValue, rankedValue } from "@/lib/ranking-value";
import type { Server, ServerGrowthStat } from "@/types/server";
import type { PostLocale } from "@/types/post";
import { isRecentlyPinged } from "@/utils/server-freshness";
import { getTranslations } from "next-intl/server";
import { Body, ellipsis, Header, Slots } from "./parts";
import { loadPicture } from "./picture";
import { ogResponse } from "./response";
import { printable } from "./text";
import { bevel, OG_COLORS } from "./theme";

export const OG_REVALIDATE_SECONDS = 600;
const get = <T,>(path: string) => apiFetch<T>(path, { next: { revalidate: OG_REVALIDATE_SECONDS } });

const Letter = ({ name, size }: { name: string; size: number }) => (
  <div
    style={{
      display: "flex",
      flexShrink: 0,
      alignItems: "center",
      justifyContent: "center",
      width: size,
      height: size,
      borderRadius: size / 9,
      background: OG_COLORS.navy,
      color: "#fff",
      fontSize: size / 2,
      fontWeight: 800,
    }}
  >
    {name.trim().charAt(0).toUpperCase() || "?"}
  </div>
);

const ServerIcon = ({ name, icon, size }: { name: string; icon: string | null; size: number }) =>
  icon ? (
    <img src={icon} alt="" width={size} height={size} style={{ borderRadius: size / 9 }} />
  ) : (
    <Letter name={name} size={size} />
  );

const loadServerIcon = (imageUrl: string | null | undefined, size: number) =>
  loadPicture(imageUrl ? `${imageUrl}.png` : null, size, size, true);

export async function siteImage(locale: string) {
  const [t, stats] = await Promise.all([
    getTranslations({ locale, namespace: "Og" }),
    get<{ totalRecords: number; totalServers: number; playersOnline: number }>("/website-stats"),
  ]);
  const format = (value: number) => value.toLocaleString(locale);
  const records = stats.totalRecords.toLocaleString(locale, { notation: "compact", maximumFractionDigits: 1 });

  return ogResponse(locale, OG_REVALIDATE_SECONDS, (logo) => (
    <Body>
      <Header
        compact
        picture={<img src={logo} alt="" width={150} height={150} />}
        title="Minecraft Stats"
        subtitle={t("tagline")}
        value={{ text: format(stats.playersOnline), label: t("playersOnline") }}
      />
      <Slots
        slots={[
          { value: format(stats.totalServers), label: t("servers") },
          { value: records, label: t("records") },
          { value: t("free"), label: t("forEveryone") },
        ]}
      />
    </Body>
  ));
}

export async function serverImage(locale: string, id: number) {
  const [t, { server, growthStat }] = await Promise.all([
    getTranslations({ locale, namespace: "Og" }),
    get<{ server: Server; growthStat: ServerGrowthStat | null }>(`/servers/${id}`),
  ]);
  const [votes, icon] = await Promise.all([
    get<{ monthlyVoteCount: number }>(`/servers/${id}/vote-status`),
    loadServerIcon(server.imageUrl, 128),
  ]);
  const format = (value: number | null | undefined) => value?.toLocaleString(locale) ?? "—";
  const online = isRecentlyPinged(server.lastStatsAt ?? null, Date.now()) && server.lastPlayerCount != null;
  const weekly = growthStat?.weeklyGrowth;

  return ogResponse(locale, OG_REVALIDATE_SECONDS, () => (
    <Body>
      <Header
        picture={<ServerIcon name={server.name} icon={icon} size={128} />}
        title={printable(server.name)}
        subtitle={server.port === 25565 ? server.address : `${server.address}:${server.port}`}
        value={online ? { text: format(server.lastPlayerCount), label: t("playersOnline") } : { text: "—", label: t("offline") }}
      />
      <Slots
        slots={[
          { value: format(server.peakPlayerCount), label: t("record") },
          { value: weekly == null ? "—" : formatGrowth(weekly), label: t("weekly") },
          { value: format(votes.monthlyVoteCount), label: t("votes") },
        ]}
      />
    </Body>
  ));
}

const MEDALS = [
  { background: "#ffc52b", color: "#3b2300", ...bevel("#ffe79a", "#c47f00") },
  { background: "#c6cbd3", color: "#10141c", ...bevel("#f1f3f6", "#868d99") },
  { background: "#d98a4e", color: "#3a1b05", ...bevel("#f3bd91", "#96541f") },
];

export async function rankingImage(locale: string, sort: RankingSort) {
  const [t, { data }] = await Promise.all([
    getTranslations({ locale, namespace: "Discord" }),
    getRanking(sort, 3),
  ]);
  const rows = await Promise.all(
    data.map(async (entry) => {
      const value = rankedValue(sort, entry);
      return {
        id: entry.server.id,
        name: entry.server.name,
        icon: await loadServerIcon(entry.server.imageUrl, 72),
        value: formatRankedValue(sort, value, locale),
      };
    })
  );

  return ogResponse(locale, OG_REVALIDATE_SECONDS, () => (
    <Body>
      <div style={{ display: "block", lineClamp: 2, fontSize: 52, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.035em" }}>
        {t(`top.${sort}`)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: "auto" }}>
        {rows.map((row, index) => (
          <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 46, fontWeight: 800 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 63,
                height: 63,
                borderLeft: `4px solid ${OG_COLORS.outline}`,
                borderRight: `4px solid ${OG_COLORS.outline}`,
                borderRadius: 8,
                fontSize: 33,
                ...MEDALS[index],
              }}
            >
              {index + 1}
            </div>
            <ServerIcon name={row.name} icon={row.icon} size={72} />
            <div style={{ ...ellipsis, flex: 1, minWidth: 0 }}>{printable(row.name)}</div>
            <div style={{ display: "flex", letterSpacing: "-0.03em" }}>{row.value}</div>
          </div>
        ))}
      </div>
    </Body>
  ));
}

export async function articleImage(locale: string, slug: string) {
  const post = await getPostBySlug(slug, locale as PostLocale);
  const cover = await loadPicture(post.coverImage, 1084, 286);
  const title = (
    <div style={{ display: "block", lineClamp: cover ? 2 : 4, fontWeight: 800, fontSize: cover ? 44 : 68, lineHeight: 1.12, letterSpacing: "-0.035em" }}>
      {printable(post.title)}
    </div>
  );

  return ogResponse(locale, OG_REVALIDATE_SECONDS, () =>
    cover ? (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <img src={cover} alt="" width={1084} height={286} />
        <div style={{ display: "flex", padding: "24px 44px" }}>{title}</div>
      </div>
    ) : (
      <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "38px 44px" }}>{title}</div>
    )
  );
}
