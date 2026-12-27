import JsonLd from './json-ld';
import PageHero from './page-hero';
import { NextStep, Related } from './service-page';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { copyOf, headerCopy } from '@/lib/copy';
import type { Locale } from '@/lib/languages';
import { sectorData } from '@/lib/seo';
import { quotePath, sectorPaths, sectors, type SectorSlug } from '@/lib/services';

export default function SectorPage({ slug, locale }: { slug: SectorSlug; locale: Locale }) {
  const copy = copyOf(locale), s = copy.sectors[slug], t = copy.site, paths = sectorPaths(slug);
  return <>
    <SiteHeader locale={locale} paths={paths} t={headerCopy(locale)} />
    <main id="content">
      <PageHero locale={locale} parent={[t.nav.sectors, '#sectors']} name={s.name} title={s.title} image={sectors[slug].image} alt={s.alt} cta={t.service.cta} href={quotePath(locale)} />
      <section className="gets"><p>{s.intro}</p></section>
      {s.long && <section className="faq">{[...s.long.who, ...s.long.needs, ...(s.long.faq ?? [])].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>}
      <Related locale={locale} title={t.sector.services} slugs={sectors[slug].services.slice(0, 3)} />
      <NextStep locale={locale} quote={quotePath(locale)} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={sectorData(locale, slug)} />
  </>;
}
