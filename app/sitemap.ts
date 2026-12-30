import type { MetadataRoute } from 'next';
import { languageUrls, listed } from '@/lib/seo';
import { homePaths, pathIn, quotePaths, sectorPaths, sectors, sectorSlugs, servicePaths, services, serviceSlugs, siteOrigin } from '@/lib/services';

/** Day of the last real change to the text or images, by hand: search engines stop trusting a date that moves by itself. */
const changed = '2026-12-27';

export default function sitemap(): MetadataRoute.Sitemap {
  const picture = (image: string) => [`${siteOrigin}/visuals/${image}-page-1920.webp`];
  const pages = [
    { paths: homePaths, images: [siteOrigin + '/visuals/eyes-2400.webp'] },
    ...serviceSlugs.map((slug) => ({ paths: servicePaths(slug), images: picture(services[slug].image) })),
    ...sectorSlugs.map((slug) => ({ paths: sectorPaths(slug), images: picture(sectors[slug].image) })),
    { paths: quotePaths, images: undefined },
  ];
  return pages.flatMap(({ paths, images }) => listed.map((l) => ({ url: siteOrigin + pathIn(paths, l.code), lastModified: changed, images, alternates: { languages: languageUrls(paths) } })));
}
