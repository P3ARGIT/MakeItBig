import 'server-only';
import { assistantCopy, type AssistantCopy } from './assistant-copy';
import { languages, isSource, sourceLocales, type Locale, type SourceLocale, type WorldLocale } from './languages';
import { quoteCopy, type QuoteCopy } from './quote-copy';
import { sectors, sectorSlugs, services, serviceSlugs, type SectorCopy, type SectorSlug, type ServiceCopy, type ServiceSlug } from './services';
import { quoteShort, siteCopy, type HeaderCopy, type SiteCopy, type ViewerCopy } from './site-copy';

/** `long` holds what only nl, fr and en have. Pages in the other languages leave those sections out. */
type ServiceLong = Pick<ServiceCopy, 'uses' | 'gets' | 'bring' | 'choices' | 'faq'>;
type SectorLong = Pick<SectorCopy, 'who' | 'needs' | 'faq'>;
type ServiceText = Omit<ServiceCopy, keyof ServiceLong> & { alt: string; long?: ServiceLong };
type SectorText = Omit<SectorCopy, keyof SectorLong> & { alt: string; long?: SectorLong };
export type Copy = { site: SiteCopy; quote: QuoteCopy; assistant: AssistantCopy; services: Record<ServiceSlug, ServiceText>; sectors: Record<SectorSlug, SectorText> };

const each = <K extends string, V>(keys: readonly K[], make: (key: K) => V) => Object.fromEntries(keys.map((key) => [key, make(key)])) as Record<K, V>;
const written = each(sourceLocales, (l: SourceLocale): Copy => ({
  site: siteCopy[l], quote: quoteCopy[l], assistant: assistantCopy[l],
  services: each(serviceSlugs, (slug) => ({ ...services[slug][l], alt: services[slug].alt[l], long: services[slug][l] })),
  sectors: each(sectorSlugs, (slug) => ({ ...sectors[slug][l], alt: sectors[slug].alt[l], long: sectors[slug][l] })),
}));

/** One file per translated language, lib/i18n/<code>.json. `node tests/languages.mjs` compares each with the English text. */
const files = import.meta.glob<Copy>(['./i18n/*.json', '!./i18n/*.reference.json'], { eager: true, import: 'default' });

/** All text in one language. Server only: a component in the browser gets the part it needs as a prop. */
export const copyOf = (l: Locale): Copy => (isSource(l) ? written[l] : files[`./i18n/${l}.json`]);

/** The translated languages that have their file; the others do not exist for the visitor. */
export const worldLocales = languages.map((l) => l.code).filter((l): l is WorldLocale => !isSource(l) && Boolean(copyOf(l)));
export const worldLocale = (path: string) => worldLocales.find((l) => l.toLowerCase() === path);

export const headerCopy = (l: Locale): HeaderCopy => { const { skip, menu, close, home, languages: label, nav, quote } = copyOf(l).site; return { skip, menu, close, home, languages: label, nav, quote, quoteShort: quoteShort[l] }; };
export const viewerCopy = (l: Locale): ViewerCopy => { const { processTitle, viewerStages, viewerLabel, viewerStage, viewerFail } = copyOf(l).site; return { processTitle, viewerStages, viewerLabel, viewerStage, viewerFail }; };

/** Names to show, with the English one that is stored for Dries. */
export type ServiceName = { slug: ServiceSlug; name: string; stored: string };
export const serviceNames = (l: Locale): ServiceName[] => serviceSlugs.map((slug) => ({ slug, name: copyOf(l).services[slug].name, stored: services[slug].en.name }));
