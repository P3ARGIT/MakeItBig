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
/**
 * The word in an address. A Dutch or French page carries the word that people search for in that language; the other
 * languages use the English word. The slugs above stay the names inside the code and the stored requests.
 */
const serviceWords: Partial<Record<ServiceSlug, Partial<Record<SourceLocale, string>>>> = {
  'retail-installations': { nl: 'winkelinstallaties', fr: 'installations-pour-boutiques' },
  'interactive-sculptures': { en: 'kinetic-sculptures', nl: 'kinetische-sculpturen', fr: 'sculptures-cinetiques' },
  'light-sound-electronics': { nl: 'licht-geluid-elektronica', fr: 'lumiere-son-electronique' },
  'cnc-sculptures': { nl: 'cnc-sculpturen', fr: 'sculptures-cnc' },
  '3d-modeling': { nl: '3d-modellering', fr: 'modelisation-3d' },
  '3d-visualisation': { nl: '3d-visualisatie', fr: 'visualisation-3d' },
  'cad-engineering': { fr: 'ingenierie-cao' },
  'reverse-engineering': { fr: 'retro-ingenierie' },
  prototyping: { fr: 'prototypage' },
  '3d-printing': { nl: '3d-printen', fr: 'impression-3d' },
  'scale-models': { nl: 'maquettes-en-schaalmodellen', fr: 'maquettes' },
};
export const serviceWord = (l: Locale, slug: ServiceSlug) => (isSource(l) ? serviceWords[slug]?.[l] : undefined) ?? serviceWords[slug]?.en ?? slug;
/** From the word in an address back to the service. */
export const serviceOf = (l: Locale, word: string) => serviceSlugs.find((slug) => serviceWord(l, slug) === word);
const sectorWords: Partial<Record<SectorSlug, Partial<Record<Locale, string>>>> = {
  'marketing-agencies': { nl: 'marketingbureaus', fr: 'agences-de-communication' },
  creative: { nl: 'creatieve-sector', fr: 'secteur-creatif' },
  'industry-public': { nl: 'industrie-en-overheid', fr: 'industrie-et-secteur-public' },
};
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
export const servicePaths = (slug: ServiceSlug): Paths => ({ en: '/services/' + serviceWord('en', slug), nl: '/nl/diensten/' + serviceWord('nl', slug), fr: '/fr/services/' + serviceWord('fr', slug) });
export const sectorPaths = (slug: SectorSlug): Paths => ({ en: '/sectors/' + sectorWord('en', slug), nl: '/nl/sectoren/' + sectorWord('nl', slug), fr: '/fr/secteurs/' + sectorWord('fr', slug) });

export const homePath = (l: Locale) => pathIn(homePaths, l);
export const servicePath = (l: Locale, slug: ServiceSlug) => pathIn(servicePaths(slug), l);
export const sectorPath = (l: Locale, slug: SectorSlug) => pathIn(sectorPaths(slug), l);
export const quotePath = (l: Locale, slug = '') => pathIn(quotePaths, l) + (slug ? '?service=' + slug : '');
