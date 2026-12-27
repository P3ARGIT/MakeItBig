/* oxlint-disable next/no-img-element */
import { ChevronRight } from 'lucide-react';
import EyeWall from './eye-wall';
import FormViewer from './form-viewer';
import GuidedAssistant from './guided-assistant';
import Headline from './headline';
import JsonLd from './json-ld';
import LanguageHint from './language-hint';
import OpeningFace from './opening-face';
import Scene from './scene';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import TypeStart from './type-start';
import Card, { ServiceCard } from './card';
import { businessData } from '@/lib/seo';
import { homePath, sectorPath, sectors, sectorSlugs, servicePath, services, technicalSlugs, whatsapp, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export const homePaths = { nl: homePath('nl'), fr: homePath('fr'), en: homePath('en') };

export default function HomePage({ locale }: { locale: Locale }) {
  const t = siteCopy[locale], retail = services['retail-installations'], kinetic = services['interactive-sculptures'];
  const [outside, inside] = t.insideTitle.split(/(?<=\.) /);
  return <>
    <SiteHeader locale={locale} paths={homePaths} />
    <main id="content">
      <EyeWall alt={t.heroAlt}><div className="hero-copy"><h1><Headline text={t.heroTitle} lang="en" /> <small>{t.heroText}</small></h1></div><TypeStart /></EyeWall>

      <div id="services">
        <OpeningFace alt={t.insideAlt}>
          <p className="face-line face-outside"><Headline text={outside} /></p>
          <div className="face-line face-inside"><p><Headline text={inside} /></p><h2><a className="more" href={servicePath(locale, 'interactive-sculptures')}>{kinetic[locale].name}<ChevronRight aria-hidden="true" /></a></h2></div>
        </OpeningFace>

        <Scene className="retail" theme="light" darkUntil={.18}><div className="pin"><div className="retail-window">
          <picture><source media="(max-aspect-ratio: 4/5)" srcSet="/visuals/retail-tall-1080.webp" width={1080} height={1920} />
            <img src="/visuals/retail-wide-2400.webp" srcSet="/visuals/retail-wide-1200.webp 1200w, /visuals/retail-wide-2400.webp 2400w" sizes="max(100vw, 178vh)" width={2400} height={1350} alt={retail.alt[locale]} loading="lazy" decoding="async" /></picture>
          <div className="retail-copy"><h2>{retail[locale].name}</h2><p><Headline text={retail[locale].line} /></p><a className="more" href={servicePath(locale, 'retail-installations')} aria-label={`${t.more}: ${retail[locale].name}`}>{t.more}<ChevronRight aria-hidden="true" /></a></div>
        </div></div></Scene>

        <section className="gallery" data-theme="light">{(['cnc-sculptures', '3d-modeling', '3d-visualisation'] as const).map((slug) => <ServiceCard key={slug} slug={slug} locale={locale} />)}</section>
      </div>

      <FormViewer locale={locale} />

      <section id="sectors" className="sectors" data-theme="light" aria-label={t.nav.sectors}>
        {sectorSlugs.map((slug) => <Card key={slug} href={sectorPath(locale, slug)} name={sectors[slug][locale].name} line={sectors[slug][locale].line} image={sectors[slug].image} alt="" />)}
      </section>

      <Scene className="technical" theme="dark">
        <div><h2><Headline text={t.technicalTitle} seen /></h2><ul>{technicalSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}><Headline text={services[slug][locale].name} seen /><ChevronRight aria-hidden="true" /></a></li>)}</ul></div>
        <div className="rotor"><img src="/visuals/rotor-wide-2400.webp" srcSet="/visuals/rotor-wide-1200.webp 1200w, /visuals/rotor-wide-2400.webp 2400w" sizes="(max-width: 900px) 180vw, 110vw" width={2400} height={1350} alt={t.technicalAlt} loading="lazy" decoding="async" /></div>
      </Scene>

      <section className="faq" data-theme="light"><h2>{t.faqTitle}</h2>{t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
      <Scene id="contact" className="contact" theme="orange"><h2><Headline text={t.contactTitle} seen big /></h2><GuidedAssistant locale={locale} /><p>{t.contactText} <a href={whatsapp}>{t.whatsapp}</a></p></Scene>
    </main>
    <SiteFooter locale={locale} paths={homePaths} />
    <LanguageHint locale={locale} />
    <JsonLd data={businessData(locale)} />
  </>;
}
