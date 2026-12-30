export const OG_SIZE = { width: 1200, height: 630 };

/** `path` is one of `site`, `servers/:id`, `rankings/:sort` or `blog/:slug`. */
export const ogImage = (locale: string, path: string, alt: string) => ({
  url: `/og/${locale}/${path}`,
  ...OG_SIZE,
  alt,
  type: "image/png",
});
