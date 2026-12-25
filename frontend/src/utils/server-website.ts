function trimTrailingSlashes(value: string) {
  let end = value.length;
  while (end > 0 && value[end - 1] === "/") end--;
  return value.slice(0, end);
}

/**
 * Strips any leading scheme from a website value, tolerating malformed ones like
 * `https//host` (missing colon) or duplicated slashes, plus trailing slashes.
 * `https://example.com/` -> `example.com`, `https//example.com` -> `example.com`.
 */
export function cleanWebsiteHost(value: string | null | undefined): string {
  if (!value) return "";
  return trimTrailingSlashes(value.trim().replace(/^\s*https?:?\/\/+/i, ""));
}

/**
 * Builds a safe absolute URL for opening a server website, regardless of whether
 * the stored value already includes a (possibly malformed) scheme. Always returns
 * a clean single `https://` prefix. Returns "" for empty input.
 */
export function toWebsiteHref(value: string | null | undefined): string {
  const host = cleanWebsiteHost(value);
  return host ? `https://${host}` : "";
}
