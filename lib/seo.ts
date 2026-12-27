import type { Metadata } from 'next';
import { copyOf } from './copy';
import { language, languages, type Locale } from './languages';
import { homePath, homePaths, pathIn, phone, quotePaths, sectorPaths, sectors, services, servicePath, servicePaths, serviceSlugs, siteOrigin, type Paths, type SectorSlug, type ServiceSlug } from './services';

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
export const quoteMeta = (l: Locale) => pageMeta(l, quotePaths, copyOf(l).site.quotePage.seo, copyOf(l).site.quotePage.description);
export function serviceMeta(l: Locale, slug: ServiceSlug) {
  const s = copyOf(l).services[slug];
  return pageMeta(l, servicePaths(slug), `${s.seo} | MAKE IT BIG`, s.intro, services[slug].image, s.alt);
}
export function sectorMeta(l: Locale, slug: SectorSlug) {
  const s = copyOf(l).sectors[slug];
  return pageMeta(l, sectorPaths(slug), `${s.seo} | MAKE IT BIG`, s.intro, sectors[slug].image);
}

const areaServed = [['BE', 'Belgium'], ['NL', 'Netherlands'], ['LU', 'Luxembourg']].map(([identifier, name]) => ({ '@type': 'Country', identifier, name }));
const businessId = siteOrigin + '/#studio';

export const businessData = (l: Locale) => ({
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': businessId, name: 'MAKE IT BIG', url: siteOrigin + homePath(l),
  description: copyOf(l).site.seoDescription, image: siteOrigin + '/og/eyes.jpg', telephone: phone, areaServed,
  address: { '@type': 'PostalAddress', streetAddress: 'Ter Stratenweg 29', postalCode: '2520', addressLocality: 'Ranst', addressRegion: 'Antwerpen', addressCountry: 'BE' },
  hasOfferCatalog: { '@type': 'OfferCatalog', name: copyOf(l).site.nav.services, itemListElement: serviceSlugs.map((slug) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: copyOf(l).services[slug].name, url: siteOrigin + servicePath(l, slug) } })) },
});
export const serviceData = (l: Locale, slug: ServiceSlug) => {
  const s = copyOf(l).services[slug]; const url = siteOrigin + servicePath(l, slug);
  return [
    { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.intro, url, image: `${siteOrigin}/og/${services[slug].image}.jpg`, areaServed, provider: { '@type': 'ProfessionalService', '@id': businessId, name: 'MAKE IT BIG', telephone: phone, url: siteOrigin } },
    breadcrumbs(l, s.name, url),
  ];
};
export const breadcrumbs = (l: Locale, name: string, url: string) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MAKE IT BIG', item: siteOrigin + homePath(l) }, { '@type': 'ListItem', position: 2, name, item: url }] });
