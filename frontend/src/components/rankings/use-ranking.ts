import useSWR from "swr";
import useSWRImmutable from "swr/immutable";
import { fetcher } from "@/app/_cheatcode";
import type { RankingSort } from "@/http/rankings";
import { getClientApiUrl } from "@/lib/domain";
import { type Filters, NO_FILTERS, toApiQuery } from "./filters";
import { type RankingPage, toRankingPage } from "./server-row";

const fetchRankingPage = async (url: string) => toRankingPage(await fetcher(url));

/** `initial` is the unfiltered first page rendered on the server, so showing it costs no request. */
export function useRanking(sort: RankingSort, filters: Filters, initial: RankingPage | null, limit?: number) {
  const query = toApiQuery(sort, filters, limit);
  const isInitial = initial !== null && query === toApiQuery(sort, NO_FILTERS, limit);

  const { data, error, isValidating, mutate } = useSWR(
    isInitial ? null : `${getClientApiUrl()}/servers/paginate?${query}`,
    fetchRankingPage,
    { keepPreviousData: true }
  );

  const hasFailed = !isInitial && error !== undefined;
  const staleResult = isInitial ? initial : (data ?? initial);

  return {
    // A failed request shows no list rather than one that does not match the filters.
    result: hasFailed ? null : staleResult,
    hasFailed,
    isLoading: !isInitial && isValidating,
    retry: () => mutate(),
  };
}

/** The list rendered on the server, fetched here only when that request failed. */
export function useFilterOptions<T>(path: "categories" | "languages", initial: T[]): T[] {
  const { data } = useSWRImmutable<T[]>(initial.length > 0 ? null : `${getClientApiUrl()}/${path}`, fetcher);
  return data ?? initial;
}
