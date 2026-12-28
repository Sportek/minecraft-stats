/**
 * Production home domain per locale. hreflang/canonical always point at these
 * (not staging/localhost) so search engines index the real URLs. Each locale is
 * unprefixed on its own home domain, so the path passed in must be locale-free.
 */
export const LOCALE_HOME: Record<string, string> = {
  fr: "https://minecraft-stats.fr",
  en: "https://minecraft-stats.com",
  // Spanish has no dedicated domain: it is served prefixed on the international (.com) host.
  es: "https://minecraft-stats.com/es",
};

/**
 * Production home of a locale, usable without request headers. Pages under
 * `[locale]` must stay header-free to be statically rendered / ISR-cached, so
 * they derive absolute URLs from the locale rather than from the request host.
 */
export function localeHome(locale: string): string {
  return LOCALE_HOME[locale] ?? LOCALE_HOME.en;
}
