'use client';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { homePath, locales, quotePath, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

/** `paths` holds the address of this same page in every language. */
export default function SiteHeader({ locale, paths, quote, overlay = false }: { locale: Locale; paths: Record<Locale, string>; quote?: string; overlay?: boolean }) {
  const t = siteCopy[locale];
  const [solid, setSolid] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const home = homePath(locale);
  return <header className={'site-header' + (solid || open || !overlay ? ' solid' : '') + (open ? ' open' : '')}>
    <a className="skip-link" href="#content">{t.skip}</a>
    <a className="wordmark" href={home} aria-label={t.home}>MAKE IT BIG</a>
    <div className="header-menu" id="site-menu">
      <nav aria-label={t.menu}>{(['services', 'sectors', 'process', 'contact'] as const).map((key) => <a key={key} href={`${home}#${key}`} onClick={() => setOpen(false)}>{t.nav[key]}</a>)}</nav>
      <nav className="languages" aria-label={t.languages}>{locales.map((l) => <a key={l} href={paths[l]} hrefLang={l} lang={l} aria-label={siteCopy[l].lang} aria-current={l === locale ? 'true' : undefined}>{l.toUpperCase()}</a>)}</nav>
    </div>
    <a className="button header-quote" href={quote || quotePath(locale)}>{t.quote}</a>
    <button type="button" className="menu-toggle" aria-label={open ? t.close : t.menu} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>{open ? <X size={24} /> : <Menu size={24} />}</button>
  </header>;
}
