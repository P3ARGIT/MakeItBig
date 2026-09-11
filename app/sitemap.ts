import { siteOrigin, serviceSlugs, servicePath } from '@/lib/services';
export default function sitemap() { return [{ url: siteOrigin }, ...serviceSlugs.flatMap(slug => ['en', 'nl'].map(locale => ({ url: siteOrigin + servicePath(locale as 'en' | 'nl', slug) }))), { url: siteOrigin + '/quote' }, { url: siteOrigin + '/nl/offerte' }]; }
