import { notFound } from 'next/navigation';
import JsonLd from './json-ld';
import { NextStep, Related } from './service-page';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import Visual from './visual';
import { breadcrumbs } from '@/lib/seo';
import { homePath, isSector, quotePath, sectorPath, sectors, siteOrigin, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function SectorPage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isSector(slug)) notFound();
  const s = sectors[slug][locale], t = siteCopy[locale];
  const paths = { nl: sectorPath('nl', slug), fr: sectorPath('fr', slug), en: sectorPath('en', slug) };
  return <>
    <SiteHeader locale={locale} paths={paths} />
    <main id="content" className="inner">
      <section className="page-hero"><div><nav className="crumbs" aria-label="Breadcrumb"><a href={homePath(locale)}>Make It Big</a><a href={homePath(locale) + '#sectors'}>{t.nav.sectors}</a></nav>
        <p className="page-kind">{s.name}</p><h1>{s.title}</h1><p className="lead">{s.intro}</p><a className="button" href={quotePath(locale)}>{t.service.cta}</a></div>
        <Visual name={sectors[slug].image} alt="" sizes="(max-width: 900px) 100vw, 55vw" priority /></section>
      <section className="audiences"><h2>{t.sector.who}</h2><dl>{s.who.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>
      <section className="promises"><h2>{t.sector.needs}</h2><dl>{s.needs.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>
      <Related locale={locale} title={t.sector.services} slugs={sectors[slug].services} />
      <NextStep locale={locale} quote={quotePath(locale)} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={breadcrumbs(locale, s.name, siteOrigin + paths[locale])} />
  </>;
}
