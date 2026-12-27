import { isSource, type Locale, type SourceLocale } from './languages';

/** Addresses and names of pages, without any copy, so that the browser can use them. */
/** Set while building (scripts/deploy) and written into the server and the browser code alike. */
export const siteOrigin = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'http://localhost:3000';
export const phone = '+32472276809';
export const whatsapp = 'https://wa.me/32472276809';

/** Order here is the order on the site. */
export const sculptureSlugs = ['retail-installations', 'interactive-sculptures', 'light-sound-electronics', 'cnc-sculptures', '3d-modeling', '3d-visualisation'] as const;
export const technicalSlugs = ['cad-engineering', 'reverse-engineering', 'prototyping', '3d-printing', 'scale-models'] as const;
export const serviceSlugs = [...sculptureSlugs, ...technicalSlugs] as const;
export type ServiceSlug = (typeof serviceSlugs)[number];
export const sectorSlugs = ['marketing-agencies', 'creative', 'industry-public'] as const;
export type SectorSlug = (typeof sectorSlugs)[number];
export const isService = (s: string): s is ServiceSlug => (serviceSlugs as readonly string[]).includes(s);
/** The slug in the address is English, unless a language has its own word for it. */
const sectorWords: Partial<Record<SectorSlug, Partial<Record<Locale, string>>>> = { 'marketing-agencies': { nl: 'marketingbureaus', fr: 'agences-de-communication' } };
export const sectorWord = (l: Locale, slug: SectorSlug) => sectorWords[slug]?.[l] ?? slug;
/** From the word in an address back to the sector. */
export const sectorOf = (l: Locale, word: string) => sectorSlugs.find((slug) => sectorWord(l, slug) === word);

/**
 * One page in every language. A page only passes its three written addresses (`paths`); `pathIn(paths, 'ja')` works out
 * the other 27, which are the English address behind the language code: /services/x becomes /ja/services/x.
 */
export type Paths = Record<SourceLocale, string>;
export const pathIn = (paths: Paths, l: Locale) => (isSource(l) ? paths[l] : '/' + l.toLowerCase() + (paths.en === '/' ? '' : paths.en));

export const homePaths: Paths = { en: '/', nl: '/nl', fr: '/fr' };
export const quotePaths: Paths = { en: '/quote', nl: '/nl/offerte', fr: '/fr/devis' };
export const servicePaths = (slug: string): Paths => ({ en: '/services/' + slug, nl: '/nl/diensten/' + slug, fr: '/fr/services/' + slug });
export const sectorPaths = (slug: SectorSlug): Paths => ({ en: '/sectors/' + sectorWord('en', slug), nl: '/nl/sectoren/' + sectorWord('nl', slug), fr: '/fr/secteurs/' + sectorWord('fr', slug) });

export const homePath = (l: Locale) => pathIn(homePaths, l);
export const servicePath = (l: Locale, slug: string) => pathIn(servicePaths(slug), l);
export const sectorPath = (l: Locale, slug: SectorSlug) => pathIn(sectorPaths(slug), l);
export const quotePath = (l: Locale, slug = '') => pathIn(quotePaths, l) + (slug ? '?service=' + slug : '');
