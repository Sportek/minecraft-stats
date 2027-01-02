import { Category, Language, Server, ServerGrowthStat, ServerStat } from "@/types/server";
import { apiFetch } from "./client";

/**
 * Classements des pages /rankings. Chaque tri est servi par le même endpoint
 * `/servers/paginate` (avec `?sort=`), donc chaque entrée a la forme d'une ligne
 * de classement standard : le serveur + ses stats 24h + ses relations.
 * Chaque tri est aussi le segment d'URL de sa page dédiée (/rankings/<sort>).
 */
export const RANKING_SORTS = ["players", "trending", "votes", "peak", "newest"] as const;

/** Taille d'un classement affiché : un podium de `PODIUM_SIZE` puis la liste des suivants. */
export const RANKING_LIMIT = 25;
export const PODIUM_SIZE = 3;

export type RankingSort = (typeof RANKING_SORTS)[number];

export const isRankingSort = (value: string): value is RankingSort =>
  (RANKING_SORTS as readonly string[]).includes(value);

export interface RankingEntry {
  server: Server;
  stats: ServerStat[];
  categories: Category[];
  growthStat: ServerGrowthStat | null;
  // Votes du mois courant. Renseigné (>0) uniquement pour le classement "votes".
  monthlyVoteCount: number;
}

export interface RankingResponse {
  data: RankingEntry[];
  meta: {
    total: number;
    perPage: number;
    currentPage: number;
    lastPage: number;
    firstPage: number;
  };
}

/**
 * Récupère un classement côté serveur (RSC) pour un rendu SEO-friendly. On passe
 * par `getBaseUrl()` (INTERNAL_API_URL en Docker) et non par le domaine public,
 * pour éviter les problèmes de loopback NAT. ISR : revalidation toutes les 10 min,
 * alignée sur le TTL du cache backend.
 */
export const getRanking = (sort: RankingSort, limit = 15): Promise<RankingResponse> =>
  apiFetch<RankingResponse>(`/servers/paginate?sort=${sort}&limit=${limit}`, {
    next: { revalidate: 600 },
  });

/** An empty list means the request failed: the browser then loads it itself. */
export const getFilterOptions = () =>
  Promise.all([
    apiFetch<Category[]>("/categories", { next: { revalidate: 600 } }).catch((): Category[] => []),
    apiFetch<Language[]>("/languages", { next: { revalidate: 600 } }).catch((): Language[] => []),
  ]);

export const getServersByIds = (ids: number[], next?: { revalidate: number }) =>
  apiFetch<RankingResponse>(`/servers/paginate?ids=${ids.join()}&limit=${ids.length}`, { next });
