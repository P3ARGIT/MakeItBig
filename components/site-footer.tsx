import { copyOf } from '@/lib/copy';
import { language, sourceLocales, type Locale } from '@/lib/languages';
import { homePath, pathIn, phone, sectorPath, sectorSlugs, servicePath, serviceSlugs, whatsapp, type Paths } from '@/lib/paths';
import { privacyPaths } from '@/lib/privacy';

/** Lists the checked languages only, so that search engines spend their time there. All 30 are behind the flag in the header. */
export default function SiteFooter({ locale, paths }: { locale: Locale; paths: Paths }) {
  const { site: t, quote, services, sectors } = copyOf(locale);
  return <footer className="site-footer">
    <div className="footer-columns">
      <div><a className="wordmark" href={homePath(locale)}>MAKE IT BIG</a><address>{t.address}<br /><a href={'tel:' + phone} dir="ltr">+32 472 27 68 09</a><br /><a href={whatsapp}>WhatsApp</a></address></div>
      <nav aria-labelledby="footer-services"><h2 id="footer-services">{t.nav.services}</h2><ul>{serviceSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>{services[slug].name}</a></li>)}</ul></nav>
      <nav aria-labelledby="footer-sectors"><h2 id="footer-sectors">{t.nav.sectors}</h2><ul>{sectorSlugs.map((slug) => <li key={slug}><a href={sectorPath(locale, slug)}>{sectors[slug].name}</a></li>)}</ul></nav>
    </div>
    <nav className="footer-languages" aria-label={t.languages}><ul>{sourceLocales.map((l) => <li key={l}><a className="tongue" href={pathIn(paths, l)} hrefLang={l} lang={l} dir={language(l).dir} aria-current={l === locale ? 'true' : undefined}>{language(l).name}</a></li>)}</ul></nav>
    <details id="privacy"><summary>{t.privacyTitle}</summary><p>{t.privacy}</p></details>
    <p className="footer-note">© {new Date().getFullYear()} MAKE IT BIG. {t.visualsNote} <a href={pathIn(privacyPaths, locale)} style={{ textDecoration: 'underline' }}>{quote.privacy}</a></p>
  </footer>;
}
