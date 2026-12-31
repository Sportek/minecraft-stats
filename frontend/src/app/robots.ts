import { MetadataRoute } from 'next';
import { getDomainConfig } from '@/lib/domain-server';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { baseUrl } = await getDomainConfig();
  if (new URL(baseUrl).hostname.startsWith('staging.')) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private pages answer noindex, which crawlers only see if they may fetch them.
        // `/_next/` must stay open: without its scripts and styles, Google renders an empty page.
        disallow: '/api/',
      },
      {
        userAgent: 'GPTBot',
        disallow: '/',
      },
      {
        userAgent: 'ChatGPT-User',
        disallow: '/',
      },
      {
        userAgent: 'CCBot',
        disallow: '/',
      },
      {
        userAgent: 'anthropic-ai',
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
