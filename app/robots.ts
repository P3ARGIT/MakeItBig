import { siteOrigin } from '@/lib/paths';
export default function robots() { return { rules: { userAgent: '*', allow: '/', disallow: ['/owner', '/api/'] }, sitemap: siteOrigin + '/sitemap.xml' }; }
