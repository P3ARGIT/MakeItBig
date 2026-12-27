import { notFound } from 'next/navigation';
import JsonLd from './json-ld';
import PageHero from './page-hero';
import { NextStep, Related } from './service-page';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { copyOf, headerCopy } from '@/lib/copy';
import type { Locale } from '@/lib/languages';
import { breadcrumbs } from '@/lib/seo';
import { isSector, quotePath, sectorPath, sectorPaths, sectors, siteOrigin } from '@/lib/services';

export default function SectorPage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isSector(slug)) notFound();
  const copy = copyOf(locale), s = copy.sectors[slug], t = copy.site, paths = sectorPaths(slug);
  return <>
    <SiteHeader locale={locale} paths={paths} t={headerCopy(locale)} />
    <main id="content">
      <PageHero locale={locale} parent={[t.nav.sectors, '#sectors']} name={s.name} title={s.title} image={sectors[slug].image} alt="" cta={t.service.cta} href={quotePath(locale)} />
      {s.long ? <section className="faq">{[...s.long.who, ...s.long.needs].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section> : <section className="gets"><p>{s.intro}</p></section>}
      <Related locale={locale} title={t.sector.services} slugs={sectors[slug].services.slice(0, 3)} />
      <NextStep locale={locale} quote={quotePath(locale)} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={breadcrumbs(locale, s.name, siteOrigin + sectorPath(locale, slug))} />
  </>;
}
