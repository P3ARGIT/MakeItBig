import { notFound } from 'next/navigation';
import JsonLd from './json-ld';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { ServiceTile } from './tile';
import Visual from './visual';
import { serviceData } from '@/lib/seo';
import { homePath, isService, quotePath, servicePath, services, whatsapp, type Locale, type ServiceSlug } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function ServicePage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isService(slug)) notFound();
  const { image, alt, related } = services[slug], s = services[slug][locale], t = siteCopy[locale];
  const paths = { nl: servicePath('nl', slug), fr: servicePath('fr', slug), en: servicePath('en', slug) }, quote = quotePath(locale, slug);
  return <>
    <SiteHeader locale={locale} paths={paths} quote={quote} />
    <main id="content" className="inner">
      <section className="page-hero"><nav className="crumbs" aria-label="Breadcrumb"><a href={homePath(locale)}>Make It Big</a><a href={homePath(locale) + '#services'}>{t.nav.services}</a></nav>
        <p className="page-kind">{s.name}</p><h1>{s.title.replaceAll('3D-', '3D-\u2060')}</h1><a className="button" href={quote}>{t.service.cta}</a>
        <Visual name={image} alt={alt[locale]} sizes="(max-width: 1200px) 100vw, 1200px" priority /></section>
      <section className="gets"><h2>{t.service.gets}</h2><ul>{s.gets.map((x) => <li key={x}>{x}</li>)}</ul></section>
      <section className="faq">
        <details><summary>{t.service.about}</summary><p>{s.intro}</p></details>
        <details><summary>{t.service.uses}</summary><ul>{s.uses.map((x) => <li key={x}>{x}</li>)}</ul></details>
        {[[t.service.bring, s.bring], [t.service.choices, s.choices], ...s.faq].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>
      <Related locale={locale} title={t.service.related} slugs={related.slice(0, 2)} />
      <NextStep locale={locale} quote={quote} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={serviceData(locale, slug)} />
  </>;
}

export function Related({ locale, title, slugs }: { locale: Locale; title: string; slugs: readonly ServiceSlug[] }) {
  return <section className="related"><h2>{title}</h2><div className="tile-group">{slugs.map((slug) => <ServiceTile key={slug} slug={slug} locale={locale} as="h3" />)}</div></section>;
}
export function NextStep({ locale, quote }: { locale: Locale; quote: string }) {
  const t = siteCopy[locale];
  return <section className="contact"><h2>{t.service.next}</h2><a className="button" href={quote}>{t.quote}</a><p>{t.contactText} <a href={whatsapp}>{t.whatsapp}</a></p></section>;
}
