import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

// TLS ends before the app, so next-intl builds its redirects in http: and browsers block them as mixed content.
const INSECURE_ORIGIN = /^http:(?=\/\/(?:staging\.)?minecraft-stats\.(?:com|fr)\/)/;

const UPPERCASE_LINK_PAGE = /^((?:\/(?:fr|en|es))?\/(?:@|%40))([^/]*[A-Z][^/]*)$/;

export default function proxy(request: NextRequest) {
  const linkPage = UPPERCASE_LINK_PAGE.exec(request.nextUrl.pathname);
  if (linkPage) {
    const url = request.nextUrl.clone();
    url.pathname = `${linkPage[1]}${linkPage[2].toLowerCase()}`;
    return NextResponse.redirect(url, 308);
  }
  const response = handleI18n(request);
  const location = response.headers.get("location");
  if (location) {
    response.headers.set("location", location.replace(INSECURE_ORIGIN, "https:"));
  }
  return response;
}

export const config = {
  // Skip API routes, Next internals, and real asset files. We exclude only known
  // asset extensions (not any dot) so the locale-agnostic metadata routes
  // (sitemap.xml, robots.txt, feed.xml, manifest.webmanifest, favicon.ico) and
  // /images/* stay out of the locale rewrite — while server URLs whose slug looks
  // like a domain (e.g. /servers/12/penguin.gg) still reach the locale handling
  // and the canonical-slug redirect instead of 404ing.
  matcher: [
    "/((?!api|og/|_next|_vercel|.*\\.(?:xml|txt|webmanifest|ico|png|jpe?g|svg|webp|gif|json|js|css|woff2?|ttf|eot|map|pdf)$).*)",
  ],
};
