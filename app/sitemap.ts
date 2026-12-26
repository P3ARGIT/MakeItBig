import type { MetadataRoute } from 'next';
import { languageUrls } from '@/lib/seo';
import { homePath, locales, quotePath, sectorPath, sectorSlugs, servicePath, serviceSlugs, siteOrigin, type Locale } from '@/lib/services';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: ((l: Locale) => string)[] = [homePath, ...serviceSlugs.map((slug) => (l: Locale) => servicePath(l, slug)), ...sectorSlugs.map((slug) => (l: Locale) => sectorPath(l, slug)), (l) => quotePath(l)];
  return pages.flatMap((path) => locales.map((l) => ({ url: siteOrigin + path(l), alternates: { languages: languageUrls(path) } })));
}
