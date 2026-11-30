import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sparkyyy.app').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/signup', '/privacy', '/terms'],
        disallow: ['/api/', '/dashboard/', '/onboarding/', '/reset-password/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
