"use client";

import { useDayName } from "@/components/serveur/page/when-to-play";
import { buildWeek, summarizeWeek } from "@/components/serveur/page/week-grid";
import { toJsonLd } from "@/components/seo/structured-data";
import { useLocalFormatter } from "@/components/chart/use-local-formatter";
import type { Server, ServerStat } from "@/types/server";
import { useLocale, useTranslations } from "next-intl";

interface ServerFAQProps {
  server: Server;
  weekStats: ServerStat[] | undefined;
  players: number | null;
}

export default function ServerFAQ({ server, weekStats, players }: Readonly<ServerFAQProps>) {
  const t = useTranslations("Servers.faq");
  const locale = useLocale();
  const items = useFaqItems(server, weekStats, players ?? 0);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }} />
      <h2 className="mb-2 text-xl font-extrabold tracking-tight">{t("heading")}</h2>
      <div className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <details key={item.question} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              {item.question}
              <span aria-hidden="true" className="shrink-0 text-lg leading-none text-data transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="pb-4 text-sm leading-relaxed text-ink-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function useFaqItems(server: Server, weekStats: ServerStat[] | undefined, players: number) {
  const t = useTranslations("Servers.faq");
  const format = useLocalFormatter();
  const dayName = useDayName();
  const { name, version } = server;
  const address = `${server.address}${server.port == 25565 ? "" : `:${server.port}`}`;
  const best = weekStats && summarizeWeek(buildWeek(weekStats, 1))?.best;

  return [
    { question: t("join.question", { name }), answer: t("join.answer", { name, address }) },
    {
      question: t("playersOnline.question", { name }),
      answer: t("playersOnline.answer", { name, count: players, maxPlayers: server.lastMaxCount ?? 0 }),
    },
    {
      question: t("version.question", { name }),
      answer: version ? t("version.answerKnown", { name, version }) : t("version.answerUnknown", { name }),
    },
    { question: t("online.question", { name }), answer: t("online.answer", { name, active: String(players > 0) }) },
    { question: t("statistics.question", { name }), answer: t("statistics.answer", { name }) },
    ...(server.peakPlayerCount != null && server.peakPlayerAt
      ? [
          {
            question: t("record.question", { name }),
            answer: t("record.answer", {
              name,
              count: format.number(server.peakPlayerCount),
              date: format.date(new Date(server.peakPlayerAt).getTime(), { dateStyle: "long" }),
            }),
          },
        ]
      : []),
    ...(best
      ? [
          {
            question: t("busiest.question", { name }),
            answer: t("busiest.answer", {
              name,
              day: dayName(best.day, "long"),
              hour: format.date(new Date(2024, 0, 1, best.hour).getTime(), { hour: "numeric" }),
              count: format.number(Math.round(best.value)),
            }),
          },
        ]
      : []),
  ];
}
