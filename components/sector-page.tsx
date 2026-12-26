import { notFound } from 'next/navigation';
import JsonLd from './json-ld';
import PageHero from './page-hero';
import { NextStep, Related } from './service-page';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { breadcrumbs } from '@/lib/seo';
import { isSector, quotePath, sectorPath, sectors, siteOrigin, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function SectorPage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isSector(slug)) notFound();
  const s = sectors[slug][locale], t = siteCopy[locale];
  const paths = { nl: sectorPath('nl', slug), fr: sectorPath('fr', slug), en: sectorPath('en', slug) };
  return <>
    <SiteHeader locale={locale} paths={paths} />
    <main id="content">
      <PageHero locale={locale} parent={[t.nav.sectors, '#sectors']} name={s.name} title={s.title} image={sectors[slug].image} alt="" cta={t.service.cta} href={quotePath(locale)} />
      <section className="faq">{[...s.who, ...s.needs].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
      <Related locale={locale} title={t.sector.services} slugs={sectors[slug].services.slice(0, 3)} />
      <NextStep locale={locale} quote={quotePath(locale)} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={breadcrumbs(locale, s.name, siteOrigin + paths[locale])} />
  </>;
}
