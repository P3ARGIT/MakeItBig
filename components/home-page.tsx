import FormViewer from './form-viewer';
import GuidedAssistant from './guided-assistant';
import HeroArtwork from './hero-artwork';
import HeroVisual from './hero-visual';
import JsonLd from './json-ld';
import LanguageHint from './language-hint';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import Tile, { ServiceTile } from './tile';
import { businessData } from '@/lib/seo';
import { homePath, sculptureSlugs, sectorPath, sectors, sectorSlugs, servicePath, services, technicalSlugs, whatsapp, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export const homePaths = { nl: homePath('nl'), fr: homePath('fr'), en: homePath('en') };
const sectorImage = { creative: 'big', 'industry-public': 'maquette' };

export default function HomePage({ locale }: { locale: Locale }) {
  const t = siteCopy[locale];
  return <>
    <SiteHeader locale={locale} paths={homePaths} overlay />
    <main id="content">
      <HeroVisual alt={t.heroAlt} insideAlt={t.insideAlt}>
        <div className="hero-copy hero-first"><h1><span lang="en">{t.heroTitle}</span> <small>{t.heroText}</small></h1><a className="button" href="#contact">{t.start}</a></div>
        <p className="hero-copy hero-second">{t.insideTitle}</p>
      </HeroVisual>

      <div className="tiles">
        <section id="services" className="tile-group" aria-label={t.nav.services}>
          {sculptureSlugs.map((slug, i) => <ServiceTile key={slug} slug={slug} locale={locale} wide={i === 0} />)}
        </section>
        <FormViewer locale={locale} />
        <section id="process" className="tile wide process"><HeroArtwork alt={t.processAlt} /><div className="tile-copy"><h2>{t.processTitle}</h2></div></section>
        <section id="sectors" className="tile-group" aria-label={t.nav.sectors}>
          {sectorSlugs.map((slug) => <Tile key={slug} href={sectorPath(locale, slug)} name={sectors[slug][locale].name} line={sectors[slug][locale].line} image={sectorImage[slug]} alt="" more={t.more} />)}
        </section>
        <section className="tile wide technical">
          {/* oxlint-disable-next-line next/no-img-element */}
          <img src="/visuals/hero-wide-2400.webp" srcSet="/visuals/hero-wide-1200.webp 1200w, /visuals/hero-wide-2400.webp 2400w" sizes="(max-width: 760px) 200vw, 100vw" width={2400} height={1350} alt={t.technicalAlt} loading="lazy" decoding="async" />
          <div className="tile-copy"><h2>{t.technicalTitle}</h2><ul>{technicalSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>{services[slug][locale].name}</a></li>)}</ul></div>
        </section>
      </div>

      <section id="contact" className="contact"><h2>{t.contactTitle}</h2><GuidedAssistant locale={locale} /><p>{t.contactText} <a href={whatsapp}>{t.whatsapp}</a></p></section>
      <section className="faq"><h2>{t.faqTitle}</h2>{t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    </main>
    <SiteFooter locale={locale} paths={homePaths} />
    <LanguageHint locale={locale} />
    <JsonLd data={businessData(locale)} />
  </>;
}
