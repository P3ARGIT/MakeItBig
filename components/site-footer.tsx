import { homePath, locales, phone, sectorPath, sectors, sectorSlugs, servicePath, services, serviceSlugs, whatsapp, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function SiteFooter({ locale, paths }: { locale: Locale; paths: Record<Locale, string> }) {
  const t = siteCopy[locale];
  return <footer className="site-footer">
    <div className="footer-columns">
      <div><a className="wordmark" href={homePath(locale)}>MAKE IT BIG</a><address>{t.address}<br /><a href={'tel:' + phone}>+32 472 27 68 09</a><br /><a href={whatsapp}>WhatsApp</a></address></div>
      <nav aria-labelledby="footer-services"><h2 id="footer-services">{t.nav.services}</h2><ul className="two-columns">{serviceSlugs.map((slug) => <li key={slug}><a href={servicePath(locale, slug)}>{services[slug][locale].name}</a></li>)}</ul></nav>
      <nav aria-labelledby="footer-sectors"><h2 id="footer-sectors">{t.nav.sectors}</h2><ul>{sectorSlugs.map((slug) => <li key={slug}><a href={sectorPath(locale, slug)}>{sectors[slug][locale].name}</a></li>)}</ul></nav>
      <nav aria-labelledby="footer-languages"><h2 id="footer-languages">{t.languages}</h2><ul>{locales.map((l) => <li key={l}><a href={paths[l]} hrefLang={l} lang={l}>{siteCopy[l].lang}</a></li>)}</ul></nav>
    </div>
    <details id="privacy"><summary>{t.privacyTitle}</summary><p>{t.privacy}</p></details>
    <p className="footer-note">© {new Date().getFullYear()} MAKE IT BIG. {t.visualsNote}</p>
  </footer>;
}
