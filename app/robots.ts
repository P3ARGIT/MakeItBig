import { siteOrigin } from '@/lib/services';
export default function robots() { return { rules: { userAgent: '*', allow: '/', disallow: ['/owner', '/api/'] }, sitemap: siteOrigin + '/sitemap.xml' }; }
