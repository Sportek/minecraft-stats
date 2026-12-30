import { serverSlug } from "./server-url";

export const MAX_COMPARED = 5;

const SEPARATOR = "-vs-";

export function comparePath(servers: { id: number; name: string }[]): string {
  if (servers.length === 0) return "/compare";
  const parts = servers.map(({ id, name }) => [id, serverSlug(name)].filter(Boolean).join("-"));
  return `/compare/${parts.join(SEPARATOR)}`;
}

/** Server ids of a comparison address, in its order, or `null` when it names none that can be compared. */
export function parseCompareIds(pair: string): number[] | null {
  // Only a separator followed by an id splits: a server name may contain "vs" itself.
  const parts = pair.split(/-vs-(?=\d+(?:-|$))/);
  const ids = parts.map((part) => Number(/^(\d+)(?:-|$)/.exec(part)?.[1]));
  const isValid = ids.length <= MAX_COMPARED && ids.every(Number.isSafeInteger) && new Set(ids).size === ids.length;
  return isValid ? ids : null;
}

/** The busiest servers two by two, offered as ready-made comparisons. */
export function popularPairs<T>(servers: T[]): [T, T][] {
  return Array.from({ length: Math.floor(servers.length / 2) }, (_, index) => [servers[index * 2], servers[index * 2 + 1]]);
}
