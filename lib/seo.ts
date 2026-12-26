import type { Metadata } from 'next';
import { siteCopy } from './site-copy';
import { homePath, locales, phone, sectorPath, services, servicePath, serviceSlugs, siteOrigin, type Locale, type SectorSlug, type ServiceSlug, sectors } from './services';

const ogLocale = { nl: 'nl_BE', fr: 'fr_BE', en: 'en_GB' };
type PathFor = (locale: Locale) => string;

/** Every language version of a page, plus the version for visitors in any other language. */
export const languageUrls = (path: PathFor) => ({ ...Object.fromEntries(locales.map((l) => [l, siteOrigin + path(l)])), 'x-default': siteOrigin + path('en') });

export function pageMeta(locale: Locale, path: PathFor, title: string, description: string, image = 'head', alt?: string): Metadata {
  const url = siteOrigin + path(locale);
  const images = [{ url: `${siteOrigin}/og/${image}.jpg`, width: 1200, height: 630, alt: alt || siteCopy[locale].heroAlt }];
  return {
    title, description,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: { type: 'website', siteName: 'MAKE IT BIG', locale: ogLocale[locale], url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
  };
}
export const homeMeta = (l: Locale) => pageMeta(l, homePath, siteCopy[l].seoTitle, siteCopy[l].seoDescription);
export function serviceMeta(l: Locale, slug: ServiceSlug) {
  const s = services[slug];
  return pageMeta(l, (x) => servicePath(x, slug), `${s[l].seo} | MAKE IT BIG`, s[l].intro, s.image, s.alt[l]);
}
export const sectorMeta = (l: Locale, slug: SectorSlug) => pageMeta(l, (x) => sectorPath(x, slug), `${sectors[slug][l].seo} | MAKE IT BIG`, sectors[slug][l].intro, sectors[slug].image);

const areaServed = [['BE', 'Belgium'], ['NL', 'Netherlands'], ['LU', 'Luxembourg']].map(([identifier, name]) => ({ '@type': 'Country', identifier, name }));
const businessId = siteOrigin + '/#studio';

export const businessData = (l: Locale) => ({
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': businessId, name: 'MAKE IT BIG', url: siteOrigin + homePath(l),
  description: siteCopy[l].seoDescription, image: siteOrigin + '/og/head.jpg', telephone: phone, areaServed,
  address: { '@type': 'PostalAddress', streetAddress: 'Ter Stratenweg 29', postalCode: '2520', addressLocality: 'Ranst', addressRegion: 'Antwerpen', addressCountry: 'BE' },
  hasOfferCatalog: { '@type': 'OfferCatalog', name: siteCopy[l].nav.services, itemListElement: serviceSlugs.map((slug) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: services[slug][l].name, url: siteOrigin + servicePath(l, slug) } })) },
});
export const serviceData = (l: Locale, slug: ServiceSlug) => {
  const s = services[slug]; const url = siteOrigin + servicePath(l, slug);
  return [
    { '@context': 'https://schema.org', '@type': 'Service', name: s[l].name, description: s[l].intro, url, image: `${siteOrigin}/og/${s.image}.jpg`, areaServed, provider: { '@type': 'ProfessionalService', '@id': businessId, name: 'MAKE IT BIG', telephone: phone, url: siteOrigin } },
    breadcrumbs(l, s[l].name, url),
  ];
};
export const breadcrumbs = (l: Locale, name: string, url: string) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MAKE IT BIG', item: siteOrigin + homePath(l) }, { '@type': 'ListItem', position: 2, name, item: url }] });
