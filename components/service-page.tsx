import { notFound } from 'next/navigation';
import Headline from './headline';
import JsonLd from './json-ld';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { ServiceCard } from './card';
import PageHero from './page-hero';
import Scene from './scene';
import { copyOf, headerCopy } from '@/lib/copy';
import type { Locale } from '@/lib/languages';
import { serviceData } from '@/lib/seo';
import { isService, quotePath, servicePaths, services, whatsapp, type ServiceSlug } from '@/lib/services';

export default function ServicePage({ slug, locale }: { slug: string; locale: Locale }) {
  if (!isService(slug)) notFound();
  const { image, related } = services[slug], copy = copyOf(locale), s = copy.services[slug], t = copy.site;
  const paths = servicePaths(slug), quote = quotePath(locale, slug);
  return <>
    <SiteHeader locale={locale} paths={paths} t={headerCopy(locale)} quote={quote} />
    <main id="content">
      <PageHero locale={locale} parent={[t.nav.services, '#services']} name={s.name} title={s.title.replaceAll('3D-', '3D-\u2060')} image={image} alt={s.alt} cta={t.service.cta} href={quote} />
      {s.long ? <>
        <section className="gets"><h2>{t.service.gets}</h2><ul>{s.long.gets.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section className="faq">
          <details><summary>{t.service.about}</summary><p>{s.intro}</p></details>
          <details><summary>{t.service.uses}</summary><ul>{s.long.uses.map((x) => <li key={x}>{x}</li>)}</ul></details>
          {[[t.service.bring, s.long.bring], [t.service.choices, s.long.choices], ...s.long.faq].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </section>
      </> : <section className="gets"><h2>{t.service.about}</h2><p>{s.intro}</p></section>}
      <Related locale={locale} title={t.service.related} slugs={related} />
      <NextStep locale={locale} quote={quote} />
    </main>
    <SiteFooter locale={locale} paths={paths} />
    <JsonLd data={serviceData(locale, slug)} />
  </>;
}

export function Related({ locale, title, slugs }: { locale: Locale; title: string; slugs: readonly ServiceSlug[] }) {
  return <section className="related"><h2>{title}</h2><div className="gallery">{slugs.map((slug) => <ServiceCard key={slug} slug={slug} locale={locale} as="h3" />)}</div></section>;
}
export function NextStep({ locale, quote }: { locale: Locale; quote: string }) {
  const t = copyOf(locale).site;
  return <Scene className="contact" theme="orange"><h2><Headline text={t.service.next} seen big /></h2><a className="button" href={quote}>{t.quote}</a><p>{t.contactText} <a href={whatsapp}>{t.whatsapp}</a></p></Scene>;
}
