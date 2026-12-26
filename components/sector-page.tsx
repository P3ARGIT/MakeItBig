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
      <section className="page-hero"><nav className="crumbs" aria-label="Breadcrumb"><a href={homePath(locale)}>Make It Big</a><a href={homePath(locale) + '#sectors'}>{t.nav.sectors}</a></nav>
        <p className="page-kind">{s.name}</p><h1>{s.title}</h1><a className="button" href={quotePath(locale)}>{t.service.cta}</a>
        <Visual name={sectors[slug].image} alt="" sizes="(max-width: 1200px) 100vw, 1200px" priority /></section>
      <section className="faq">{[...s.who, ...s.needs].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
      <Related locale={locale} title={t.sector.services} slugs={sectors[slug].services.slice(0, 4)} />
      <NextStep locale={locale} quote={quotePath(locale)} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={breadcrumbs(locale, s.name, siteOrigin + paths[locale])} />
  </>;
}
