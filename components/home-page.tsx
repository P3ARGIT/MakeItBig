/* oxlint-disable next/no-img-element */
import { ChevronRight } from 'lucide-react';
import Arm from './arm';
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
import Stage from './stage';
import TypeStart from './type-start';
import Card, { ServiceCard } from './card';
import { copyOf, headerCopy, serviceNames, viewerCopy } from '@/lib/copy';
import { sentences, widest } from '@/lib/headline';
import { isSource, type Locale } from '@/lib/languages';
import { pathIn } from '@/lib/paths';
import { privacyPaths } from '@/lib/privacy';
import { homeData } from '@/lib/seo';
import { homePaths, sectorPath, sectors, sectorSlugs, servicePath, technicalSlugs, whatsapp } from '@/lib/services';
import { aboutStudio, siteCopy } from '@/lib/site-copy';

export default function HomePage({ locale }: { locale: Locale }) {
  const copy = copyOf(locale), t = copy.site, retail = copy.services['retail-installations'];
  // The last step of the assistant asks what the quote form asks, in the same words.
  const { name, email, phone, contactNote, consent, privacy, send, sending, noObligation, needContact, failed, savedTitle, savedText, reference } = copy.quote;
  const contact = { name, email, phone, contactNote, consent, privacy, send, sending, noObligation, needContact, failed, savedTitle, savedText, reference, finishLabel: (isSource(locale) ? copy : copyOf('en')).quote.finish, finishStored: !isSource(locale), privacyPath: pathIn(privacyPaths, locale) };
  const [outside, ...inside] = sentences(t.insideTitle), touch = sentences(t.armTitle);
  return <>
    <SiteHeader locale={locale} paths={homePaths} t={headerCopy(locale)} />
    <main id="content">
      <EyeWall alt={t.heroAlt} t={{ soundOn: t.soundOn, soundOff: t.soundOff }}><div className="hero-copy"><h1><Headline text={t.heroTitle} lang={t.heroTitle === siteCopy.en.heroTitle ? 'en' : undefined} /> <small>{t.heroText}</small></h1></div><TypeStart /></EyeWall>

      <div id="services">
        <OpeningFace alt={t.insideAlt}>
          <p className="face-line face-outside"><Headline text={outside} /></p>
          <div className="face-line face-inside"><p><Headline text={inside.join(' ')} /></p><h2><a className="more" href={servicePath(locale, 'interactive-sculptures')}>{copy.services['interactive-sculptures'].name}<ChevronRight aria-hidden="true" /></a></h2></div>
        </OpeningFace>

        <Scene className="retail" theme="light" darkUntil={.18} rest={.56}><div className="pin"><div className="retail-window">
          <Stage image="retail" crop="wide" play="step"><picture><source media="(max-aspect-ratio: 4/5)" srcSet="/visuals/retail-tall-1080.webp" width={1080} height={1920} />
            <img src="/visuals/retail-wide-2400.webp" srcSet="/visuals/retail-wide-1200.webp 1200w, /visuals/retail-wide-2400.webp 2400w, /visuals/retail-wide-3600.webp 3600w" sizes="max(100vw, 178vh)" width={2400} height={1350} alt={retail.alt} loading="lazy" decoding="async" /></picture></Stage>
          <div className="retail-copy"><h2>{retail.name}</h2><p><Headline text={retail.line} /></p><a className="more" href={servicePath(locale, 'retail-installations')}>{t.more}<span className="sr-only">: {retail.name}</span><ChevronRight aria-hidden="true" /></a></div>
        </div></div></Scene>

        <Scene className="arm" theme="dark" rest={.8}><div className="pin">
          <Arm alt={t.armAlt} t={{ armLabel: t.armLabel, soundOn: t.soundOn, soundOff: t.soundOff }} />
          <div className="arm-copy" style={{ '--letters': widest(touch) } as React.CSSProperties}><h2 className="arm-title">{touch.map((x) => <Headline key={x} text={x} />)}</h2><p>{t.armLine}</p><a className="more" href={servicePath(locale, 'light-sound-electronics')}>{copy.services['light-sound-electronics'].name}<ChevronRight aria-hidden="true" /></a></div>
        </div></Scene>
      </div>

      <section id="sectors" className="sectors" data-theme="light" aria-label={t.nav.sectors}>
        {sectorSlugs.map((slug) => <Card key={slug} href={sectorPath(locale, slug)} name={copy.sectors[slug].name} line={copy.sectors[slug].line} image={sectors[slug].image} alt="" />)}
      </section>

      <FormViewer t={viewerCopy(locale)} />

      <section className="gallery" data-theme="light">{(['cnc-sculptures', '3d-modeling', '3d-visualisation'] as const).map((slug) => <ServiceCard key={slug} slug={slug} locale={locale} />)}</section>

      <Scene className="technical" theme="dark">
        <div><h2><Headline text={t.technicalTitle} seen /></h2><ul>{technicalSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>{copy.services[slug].name}<ChevronRight aria-hidden="true" /></a></li>)}</ul></div>
        <div className="rotor"><Stage image="rotor" crop="wide" play="turn"><img src="/visuals/rotor-wide-2400.webp" srcSet="/visuals/rotor-wide-1200.webp 1200w, /visuals/rotor-wide-2400.webp 2400w, /visuals/rotor-wide-3600.webp 3600w" sizes="(max-width: 900px) 180vw, 110vw" width={2400} height={1350} alt={t.technicalAlt} loading="lazy" decoding="async" /></Stage></div>
      </Scene>

      <section className="faq" data-theme="light"><h2>{t.faqTitle}</h2>{[...(aboutStudio[locale] ? [aboutStudio[locale]] : []), ...t.faq].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
      <Scene id="contact" className="contact" theme="orange"><h2><Headline text={t.contactTitle} seen big /></h2><GuidedAssistant locale={locale} t={copy.assistant} q={contact} services={serviceNames(locale)} /><p>{t.contactText} <a href={whatsapp}>{t.whatsapp}</a></p></Scene>
    </main>
    <SiteFooter locale={locale} paths={homePaths} />
    <LanguageHint locale={locale} />
    <JsonLd data={homeData(locale)} />
  </>;
}
