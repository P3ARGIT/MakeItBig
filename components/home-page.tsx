import { ArrowUpRight } from 'lucide-react';
import FormViewer from './form-viewer';
import GuidedAssistant from './guided-assistant';
import HeroArtwork from './hero-artwork';
import HeroVisual from './hero-visual';
import JsonLd from './json-ld';
import LanguageHint from './language-hint';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import Visual from './visual';
import { businessData } from '@/lib/seo';
import { homePath, quotePath, sectorPath, sectors, sectorSlugs, servicePath, sculptureSlugs, services, technicalSlugs, whatsapp, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export const homePaths = { nl: homePath('nl'), fr: homePath('fr'), en: homePath('en') };

export default function HomePage({ locale }: { locale: Locale }) {
  const t = siteCopy[locale];
  return <>
    <SiteHeader locale={locale} paths={homePaths} overlay />
    <main id="content">
      <section className="hero">
        <HeroVisual alt={t.heroAlt} />
        <div className="hero-copy"><h1>{t.heroTitle}</h1><p className="lead">{t.heroText}</p><GuidedAssistant locale={locale} /></div>
        <p className="hero-hint">{t.heroHint}</p>
      </section>

      <section id="services" className="services">
        <div className="section-head"><h2>{t.servicesTitle}</h2><p>{t.servicesText}</p></div>
        <ul className="service-wall">{sculptureSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>
          <Visual name={services[slug].image} alt={services[slug].alt[locale]} sizes="(max-width: 760px) 100vw, 58vw" />
          <h3>{services[slug][locale].name}<ArrowUpRight aria-hidden="true" /></h3><p>{services[slug][locale].line}</p>
        </a></li>)}</ul>
      </section>

      <section className="inside" aria-labelledby="inside-title">
        <Visual name="head-inside" alt={t.insideAlt} />
        <div className="inside-copy"><h2 id="inside-title">{t.insideTitle}</h2><dl>{t.inside.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div>
      </section>

      <FormViewer locale={locale} />

      <section id="process" className="process">
        <HeroArtwork alt={t.processAlt} />
        <div className="process-copy"><h2>{t.processTitle}</h2><ol>{t.process.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ol></div>
      </section>

      <section id="sectors" className="sectors">
        <h2>{t.sectorsTitle}</h2>
        <div className="sector-pair">{sectorSlugs.map((slug) => { const s = sectors[slug][locale]; return <article key={slug} className={'sector sector-' + slug}>
          <div className="sector-image"><Visual name={slug === 'creative' ? 'big' : 'maquette'} alt="" sizes="(max-width: 760px) 100vw, 50vw" /></div>
          <div className="sector-text"><h3>{s.name}</h3><ul>{s.who.map(([who]) => <li key={who}>{who}</li>)}</ul><a className="text-link" href={sectorPath(locale, slug)} aria-label={`${t.sectorsMore}: ${s.name}`}>{t.sectorsMore}<ArrowUpRight aria-hidden="true" /></a></div>
        </article>; })}</div>
      </section>

      <section className="technical">
        <Visual name="hero" alt={t.technicalAlt} sizes="(max-width: 900px) 100vw, 50vw" />
        <div><h2>{t.technicalTitle}</h2><p>{t.technicalText}</p>
          <ul>{technicalSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>{services[slug][locale].name}<ArrowUpRight aria-hidden="true" /></a></li>)}</ul></div>
      </section>

      <section className="area-faq">
        <div className="area"><h2>{t.areaTitle}</h2><p>{t.areaText}</p><ul>{t.countries.map((c) => <li key={c}>{c}</li>)}</ul></div>
        <div className="faq"><h2>{t.faqTitle}</h2>{t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section id="contact" className="contact">
        <div className="contact-row"><h2>{t.contactTitle}</h2><div><address>{t.address}</address><p>{t.contactText}</p></div>
          <div className="contact-actions"><a className="button" href={quotePath(locale)}>{t.quote}</a><a className="text-link" href={whatsapp}>{t.whatsapp}<ArrowUpRight aria-hidden="true" /></a></div></div>
        <p className="giant" aria-hidden="true">MAKE IT BIG</p>
      </section>
    </main>
    <SiteFooter locale={locale} paths={homePaths} />
    <LanguageHint locale={locale} />
    <JsonLd data={businessData(locale)} />
  </>;
}
