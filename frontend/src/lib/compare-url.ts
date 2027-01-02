import { serverSlug } from "./server-url";

export const MAX_COMPARED = 5;

const SEPARATOR = "-vs-";
// Server ids are 32-bit in the database: beyond that the API fails instead of answering 404.
const MAX_ID = 2_147_483_647;

export function comparePath(servers: { id: number; name: string }[]): string {
  if (servers.length === 0) return "/compare";
  // A name keeps no "vs" of its own, or "1 vs 1" would read as two servers.
  const slug = (name: string) => serverSlug(name).replace(/(?<=^|-)vs(?=-|$)/g, "versus");
  const parts = servers.map(({ id, name }) => [id, slug(name)].filter(Boolean).join("-"));
  return `/compare/${parts.join(SEPARATOR)}`;
}

/** Server ids of a comparison address, in its order, or `null` when it names none that can be compared. */
export function parseCompareIds(pair: string): number[] | null {
  const parts = pair.split(SEPARATOR);
  const ids = parts.map((part) => Number(/^(\d+)(?:-|$)/.exec(part)?.[1]));
  const isValid = ids.length <= MAX_COMPARED && ids.every((id) => id > 0 && id <= MAX_ID) && new Set(ids).size === ids.length;
  return isValid ? ids : null;
}

/** The busiest servers two by two, offered as ready-made comparisons. */
export function popularPairs<T extends { id: number }>(servers: T[]): [T, T][] {
  return Array.from({ length: Math.floor(servers.length / 2) }, (_, index) => {
    const [first, second] = [servers[index * 2], servers[index * 2 + 1]];
    return first.id < second.id ? [first, second] : [second, first];
  });
}
