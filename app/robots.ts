import { siteOrigin } from '@/lib/paths';
// The owner page keeps itself out of search engines with noindex, so its address does not have to be announced here.
export default function robots() { return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: siteOrigin + '/sitemap.xml' }; }
