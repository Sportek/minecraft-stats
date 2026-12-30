import { RANKING_LIMIT, type RankingSort } from "@/http/rankings";
import type { ServerType } from "@/types/server";

export const EDITION_LABELS: Record<ServerType, string> = { java: "Java", bedrock: "Bedrock" };

export type Edition = ServerType | null;

export interface Filters {
  search: string;
  edition: Edition;
  categoryIds: number[];
  languageIds: number[];
  page: number;
}

export const NO_FILTERS: Filters = { search: "", edition: null, categoryIds: [], languageIds: [], page: 1 };

const parseIds = (value: string | null) =>
  (value ?? "")
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);

export function parseFilters(params: URLSearchParams): Filters {
  const edition = params.get("type");

  return {
    search: params.get("q") ?? "",
    edition: edition === "java" || edition === "bedrock" ? edition : null,
    categoryIds: parseIds(params.get("cat")),
    languageIds: parseIds(params.get("lang")),
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };
}

/** Query string of the page address. Empty when nothing is filtered. */
export function toPageQuery({ search, edition, categoryIds, languageIds, page }: Filters): string {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (edition) params.set("type", edition);
  if (categoryIds.length > 0) params.set("cat", categoryIds.join(","));
  if (languageIds.length > 0) params.set("lang", languageIds.join(","));
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

export function toApiQuery(
  sort: RankingSort,
  { search, edition, categoryIds, languageIds, page }: Filters,
  limit = RANKING_LIMIT
): string {
  const params = new URLSearchParams({ sort, page: String(page), limit: String(limit) });
  if (search.trim()) params.set("search", search.trim());
  if (edition) params.set("type", edition);
  if (categoryIds.length > 0) params.set("categoryIds", categoryIds.join(","));
  if (languageIds.length > 0) params.set("languageIds", languageIds.join(","));
  return params.toString();
}

export const toggleId = (ids: number[], id: number) =>
  ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
