import type { Metadata } from 'next';
import { copyOf } from './copy';
import { language, languages, type Locale } from './languages';
import { homePath, homePaths, pathIn, phone, quotePaths, sectorPath, sectorPaths, sectors, services, servicePath, servicePaths, serviceSlugs, siteOrigin, type Paths, type SectorSlug, type ServiceSlug } from './services';

/** Search engines only get the languages that a native speaker has read (see lib/languages.ts). */
export const listed = languages.filter((l) => l.reviewed);

/** Every listed language version of a page, plus the version for visitors in any other language. */
export const languageUrls = (paths: Paths) => ({ ...Object.fromEntries(listed.map((l) => [l.code, siteOrigin + pathIn(paths, l.code)])), 'x-default': siteOrigin + paths.en });

export function pageMeta(locale: Locale, paths: Paths, title: string, description: string, image = 'eyes', alt?: string): Metadata {
  const url = siteOrigin + pathIn(paths, locale), { tag, reviewed } = language(locale);
  const images = [{ url: `${siteOrigin}/og/${image}.jpg`, width: 1200, height: 630, alt: alt || copyOf(locale).site.heroAlt }];
  return {
    title, description,
    alternates: { canonical: url, ...(reviewed && { languages: languageUrls(paths) }) },
    ...(!reviewed && { robots: { index: false, follow: true } }),
    openGraph: { type: 'website', siteName: 'MAKE IT BIG', locale: tag.split('-').filter((x) => x.length < 4).join('_'), url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
  };
}
export const homeMeta = (l: Locale) => pageMeta(l, homePaths, copyOf(l).site.seoTitle, copyOf(l).site.seoDescription);
export const quoteMeta = (l: Locale) => pageMeta(l, quotePaths, copyOf(l).site.quotePage.seo, copyOf(l).site.quotePage.description, 'retail', copyOf(l).services['retail-installations'].alt);
/** Results are cut off after some 60 characters, so a long title goes without the brand: Google shows the name of the site anyway. */
const title = (seo: string) => (seo.length > 46 ? seo : `${seo} | MAKE IT BIG`);
export function serviceMeta(l: Locale, slug: ServiceSlug) {
  const s = copyOf(l).services[slug];
  return pageMeta(l, servicePaths(slug), title(s.seo), s.description ?? s.intro, services[slug].image, s.alt);
}
export function sectorMeta(l: Locale, slug: SectorSlug) {
  const s = copyOf(l).sectors[slug];
  return pageMeta(l, sectorPaths(slug), title(s.seo), s.description ?? s.intro, sectors[slug].image, s.alt);
}

// Structured data: only what the page itself says, as one graph with fixed ids. Google no longer shows FAQ markup, so there is none.
const areaServed = [['BE', 'Belgium'], ['NL', 'Netherlands'], ['LU', 'Luxembourg']].map(([identifier, name]) => ({ '@type': 'Country', identifier, name }));
const brand = 'MAKE IT BIG', home = siteOrigin + '/', studioId = siteOrigin + '/#studio';
/** On every page but the homepage. A LocalBusiness without an address counts as an error, an Organization does not. */
const studio = { '@type': 'Organization', '@id': studioId, name: brand, url: home };
/** A service is the same thing in every language, so its id is too. */
const serviceId = (slug: ServiceSlug) => siteOrigin + servicePath('en', slug) + '#service';
const illustration = (l: Locale, file: string, width: number, height: number, caption: string) => ({
  '@type': 'ImageObject', contentUrl: `${siteOrigin}/visuals/${file}.webp`, width, height, caption, description: copyOf(l).site.visualsNote,
  creator: { '@id': studioId }, creditText: brand, copyrightNotice: '© ' + brand,
});
const crumbs = (l: Locale, name: string, item: string) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: brand, item: siteOrigin + homePath(l) }, { '@type': 'ListItem', position: 2, name, item }] });
const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

export const homeData = (l: Locale) => graph(
  { '@type': 'WebSite', '@id': siteOrigin + '/#website', url: home, name: brand, alternateName: 'Make It Big', inLanguage: listed.map((x) => x.tag), publisher: { '@id': studioId } },
  {
    '@type': 'LocalBusiness', '@id': studioId, name: brand, url: home, description: copyOf(l).site.seoDescription, telephone: phone, areaServed,
    address: { '@type': 'PostalAddress', streetAddress: 'Ter Stratenweg 29', postalCode: '2520', addressLocality: 'Ranst', addressRegion: 'Antwerpen', addressCountry: 'BE' },
    image: illustration(l, 'eyes-2400', 2400, 1000, copyOf(l).site.heroAlt),
    hasOfferCatalog: { '@type': 'OfferCatalog', name: copyOf(l).site.nav.services, itemListElement: serviceSlugs.map((slug) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', '@id': serviceId(slug), name: copyOf(l).services[slug].name, url: siteOrigin + servicePath(l, slug) } })) },
  },
);
export const serviceData = (l: Locale, slug: ServiceSlug) => {
  const s = copyOf(l).services[slug], url = siteOrigin + servicePath(l, slug);
  return graph(
    { '@type': 'Service', '@id': serviceId(slug), name: s.name, description: s.intro, url, areaServed, provider: studio, image: illustration(l, services[slug].image + '-page-1920', 1920, 1080, s.alt) },
    crumbs(l, s.name, url),
  );
};
export const sectorData = (l: Locale, slug: SectorSlug) => graph(crumbs(l, copyOf(l).sectors[slug].name, siteOrigin + sectorPath(l, slug)));
