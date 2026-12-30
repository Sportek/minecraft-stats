import { BRAND_LOGO } from "@/lib/brand";
import { getTranslations } from "next-intl/server";
import { CompareCard } from "@/components/discord/compare-card";
import { GraphCard } from "@/components/discord/graph-card";
import { RankingCard } from "@/components/discord/ranking-card";
import { ServerCard } from "@/components/discord/server-card";
import { formatGrowth } from "@/lib/format";
import { BotConversation } from "./bot-conversation";
import { ScaledCard } from "./scaled-card";

const HOUR_MS = 3_600_000;
const WEEK_HOURS = 168;

// Made-up servers and figures: the page stays static and promises nothing about real ones.
const dailyCurve = (length: number, pointsPerDay: number, base: number, swing: number) =>
  Array.from({ length }, (_, index) =>
    Math.round(base - swing * Math.cos((index / pointsPerDay) * 2 * Math.PI) + (swing / 8) * Math.sin(index / 3))
  );

const weekPoints = (base: number, swing: number) =>
  dailyCurve(WEEK_HOURS, 24, base, swing).map((players, hour) => ({ time: hour * HOUR_MS, players }));

const RANKING = [
  ["SkyRealm", 4210],
  ["Nova Survival", 3185],
  ["BlockHaven", 2470],
  ["PixelForge", 1620],
  ["EmberCraft", 980],
  ["CrystalMC", 740],
  ["Redstone City", 515],
  ["LunarCraft", 330],
] as const;

export const BotPreviews = async ({ locale }: { locale: string }) => {
  const [t, discord] = await Promise.all([getTranslations("Community"), getTranslations("Discord")]);
  const format = (value: number) => value.toLocaleString(locale);

  const previews = {
    server: (
      <ServerCard
        logo={BRAND_LOGO}
        icon={null}
        server={{ name: "Nova Survival", type: "java", version: "1.21" }}
        categories={[{ id: 1, name: "Survival", createdAt: new Date(0) }]}
        online
        history={dailyCurve(48, 48, 2600, 700)}
        labels={{ status: discord("online"), players: discord("players"), lastDay: discord("lastDay") }}
        playerCount={format(3185)}
        stats={[
          { label: discord("record"), value: format(4096) },
          { label: discord("weekly"), value: formatGrowth(0.08), positive: true },
          { label: discord("monthlyVotes"), value: format(214) },
        ]}
      />
    ),
    compare: (
      <CompareCard
        logo={BRAND_LOGO}
        period={discord("compare.period")}
        locale={locale}
        from={0}
        to={(WEEK_HOURS - 1) * HOUR_MS}
        servers={[
          { name: "Nova Survival", icon: null, status: discord("online"), points: weekPoints(2600, 700) },
          { name: "SkyRealm", icon: null, status: discord("online"), points: weekPoints(3300, 1000) },
        ]}
        rows={[
          { label: discord("compare.players"), values: [{ text: format(3185), best: false }, { text: format(4210), best: true }] },
          { label: discord("compare.record"), values: [{ text: format(4096), best: false }, { text: format(5320), best: true }] },
          { label: discord("compare.weekly"), values: [{ text: formatGrowth(0.08), best: true }, { text: formatGrowth(0.03), best: false }] },
        ]}
      />
    ),
    top: (
      <RankingCard
        logo={BRAND_LOGO}
        title={discord("top.players")}
        rows={RANKING.map(([name, players], index) => ({
          id: index,
          name,
          icon: null,
          value: format(players),
          share: players / RANKING[0][1],
        }))}
      />
    ),
    graph: (
      <GraphCard
        logo={BRAND_LOGO}
        icon={null}
        name="SkyRealm"
        period={discord("graph.periods.7d")}
        values={weekPoints(3300, 1000).map(({ players }) => players)}
        empty={discord("graph.empty")}
        stats={[
          { label: discord("graph.minimum"), value: format(2196) },
          { label: discord("graph.average"), value: format(3301) },
          { label: discord("graph.maximum"), value: format(4418) },
        ]}
      />
    ),
  };

  const commands = [
    { name: "server", icon: "tracked-servers", input: "/server Nova Survival" },
    { name: "graph", icon: "chart", input: "/graph SkyRealm" },
    { name: "compare", icon: "compare", input: "/compare Nova Survival SkyRealm" },
    { name: "top", icon: "records", input: "/top" },
  ] as const;

  return (
    <BotConversation
      labels={{ commands: t("chat.commands"), channel: t("chat.channel"), example: t("chat.example") }}
      commands={commands.map((command) => ({
        ...command,
        description: t(`commands.${command.name}`),
        reply: <ScaledCard>{previews[command.name]}</ScaledCard>,
      }))}
    />
  );
};
