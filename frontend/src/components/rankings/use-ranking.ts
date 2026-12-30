import useSWR from "swr";
import { fetcher } from "@/app/_cheatcode";
import type { RankingSort } from "@/http/rankings";
import { getClientApiUrl } from "@/lib/domain";
import { type Filters, NO_FILTERS, toApiQuery } from "./filters";
import { type RankingPage, toRankingPage } from "./server-row";

const fetchRankingPage = async (url: string) => toRankingPage(await fetcher(url));

/** `initial` is the unfiltered first page rendered on the server, so showing it costs no request. */
export function useRanking(sort: RankingSort, filters: Filters, initial: RankingPage | null) {
  const query = toApiQuery(sort, filters);
  const isInitial = initial !== null && query === toApiQuery(sort, NO_FILTERS);

  const { data, error, isValidating, mutate } = useSWR(
    isInitial ? null : `${getClientApiUrl()}/servers/paginate?${query}`,
    fetchRankingPage,
    { keepPreviousData: true }
  );

  return {
    result: isInitial ? initial : (data ?? initial),
    hasFailed: !isInitial && error !== undefined,
    isLoading: !isInitial && isValidating,
    retry: () => mutate(),
  };
}
