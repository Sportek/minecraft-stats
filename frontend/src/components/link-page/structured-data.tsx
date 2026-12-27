import { toJsonLd } from "@/components/seo/structured-data";
import { resolveAssetUrl } from "@/lib/domain";
import { linkPageUrl, officialProfiles } from "@/lib/link-page";
import type { LinkPage } from "@/types/link-page";

export function LinkPageStructuredData({ page }: Readonly<{ page: LinkPage }>) {
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: linkPageUrl(page),
    dateCreated: page.createdAt,
    dateModified: page.updatedAt,
    mainEntity: {
      "@type": "Person",
      name: page.displayName,
      alternateName: page.handle,
      description: page.bio ?? undefined,
      image: page.avatarUrl ? resolveAssetUrl(page.avatarUrl) : undefined,
      sameAs: officialProfiles(page),
    },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />;
}
