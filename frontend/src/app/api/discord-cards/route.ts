import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { CARD_WIDTH } from "@/components/discord/card-frame";
import { routing } from "@/i18n/routing";
import { ApiError } from "@/http/client";
import { loadCardCss } from "./assets";
import { GRAPH_PERIODS, graphCard, type GraphPeriod, serverCard, TOP_SORTS, topCard, voteCard } from "./cards";

function buildCard(params: URLSearchParams, locale: string) {
  const card = params.get("card");
  const id = Number(params.get("id"));
  const sort = TOP_SORTS.find((value) => value === params.get("sort"));
  const type = params.get("type");

  if (card === "server" && Number.isInteger(id) && id > 0) return serverCard(id, locale);
  const period = params.get("period") ?? "";
  if (card === "graph" && Number.isInteger(id) && id > 0 && period in GRAPH_PERIODS) return graphCard(id, period as GraphPeriod, locale);
  if (card === "vote" && Number.isInteger(id) && id > 0) return voteCard(id, locale);
  if (card === "top" && sort) return topCard(sort, type === "java" || type === "bedrock" ? type : null, locale);
  return null;
}

/** HTML and CSS of the images the Discord bot posts, built from the site's own components. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const requested = params.get("lang");
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  try {
    const card = buildCard(params, locale);
    if (!card) return NextResponse.json({ message: "Unknown card." }, { status: 400 });

    const [element, css, { renderToStaticMarkup }] = await Promise.all([
      card,
      loadCardCss(),
      import("react-dom/server"),
    ]);
    return NextResponse.json({ html: renderToStaticMarkup(element), css, width: CARD_WIDTH });
  } catch (error) {
    if (error instanceof ApiError) return NextResponse.json({ message: error.message }, { status: error.status });
    throw error;
  }
}
