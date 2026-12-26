import { ArrowUpRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import JsonLd from './json-ld';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import Visual from './visual';
import { serviceData } from '@/lib/seo';
import { homePath, isService, quotePath, servicePath, services, whatsapp, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function ServicePage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isService(slug)) notFound();
  const { image, alt, related } = services[slug], s = services[slug][locale], t = siteCopy[locale];
  const paths = { nl: servicePath('nl', slug), fr: servicePath('fr', slug), en: servicePath('en', slug) }, quote = quotePath(locale, slug);
  return <>
    <SiteHeader locale={locale} paths={paths} quote={quote} />
    <main id="content" className="inner">
      <section className="page-hero"><div><nav className="crumbs" aria-label="Breadcrumb"><a href={homePath(locale)}>Make It Big</a><a href={homePath(locale) + '#services'}>{t.nav.services}</a></nav>
        <p className="page-kind">{s.name}</p><h1>{s.title.replaceAll('3D-', '3D-\u2060')}</h1><p className="lead">{s.intro}</p><a className="button" href={quote}>{t.service.cta}</a></div>
        <Visual name={image} alt={alt[locale]} sizes="(max-width: 900px) 100vw, 55vw" priority /></section>
      <section className="uses-gets"><div><h2>{t.service.uses}</h2><ul>{s.uses.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h2>{t.service.gets}</h2><ul>{s.gets.map((x) => <li key={x}>{x}</li>)}</ul></div></section>
      <section className="prose-pair"><div><h2>{t.service.bring}</h2><p>{s.bring}</p></div><div><h2>{t.service.choices}</h2><p>{s.choices}</p></div></section>
      <section className="faq page-faq"><h2>{t.service.faq}</h2><div>{s.faq.map(([q, a]) => <details key={q} open><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <Related locale={locale} title={t.service.related} slugs={related} />
      <NextStep locale={locale} quote={quote} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={serviceData(locale, slug)} />
  </>;
}

export function Related({ locale, title, slugs }: { locale: Locale; title: string; slugs: readonly (keyof typeof services)[] }) {
  return <section className="related"><h2>{title}</h2><ul>{slugs.map((x) => <li key={x}><a href={servicePath(locale, x)}><Visual name={services[x].image} alt="" sizes="(max-width: 760px) 100vw, 33vw" /><h3>{services[x][locale].name}<ArrowUpRight aria-hidden="true" /></h3><p>{services[x][locale].line}</p></a></li>)}</ul></section>;
}
export function NextStep({ locale, quote }: { locale: Locale; quote: string }) {
  const t = siteCopy[locale];
  return <section className="contact compact"><div className="contact-row"><h2>{t.service.next}</h2><p>{t.service.nextText}</p><div className="contact-actions"><a className="button" href={quote}>{t.quote}</a><a className="text-link" href={whatsapp}>{t.whatsapp}<ArrowUpRight aria-hidden="true" /></a></div></div></section>;
}
