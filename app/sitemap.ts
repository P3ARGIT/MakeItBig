import type { MetadataRoute } from 'next';
import { homePaths, pathIn, quotePaths, sectorPaths, sectorSlugs, servicePaths, serviceSlugs, siteOrigin } from '@/lib/paths';
import { languageUrls, listed } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [homePaths, ...serviceSlugs.map(servicePaths), ...sectorSlugs.map(sectorPaths), quotePaths];
  return pages.flatMap((paths) => listed.map((l) => ({ url: siteOrigin + pathIn(paths, l.code), alternates: { languages: languageUrls(paths) } })));
}
