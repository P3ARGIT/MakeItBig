'use client';
import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useClosedRoom } from '@/lib/closed-room';
import { isStill } from '@/lib/scene';
import type { Locale } from '@/lib/languages';
import { homePath, quotePath, type Paths } from '@/lib/paths';
import type { HeaderCopy } from '@/lib/site-copy';
import LanguageMenu from './language-menu';

export default function SiteHeader({ locale, paths, t, quote }: { locale: Locale; paths: Paths; t: HeaderCopy; quote?: string }) {
  const bar = useRef<HTMLElement>(null), [open, setOpen] = useState(false), toggle = useClosedRoom(open, () => setOpen(false));
  // The bar takes the colour of the section behind it.
  useEffect(() => {
    const areas = [...document.querySelectorAll<HTMLElement>('main [data-theme]')].reverse(); let raf = 0;
    const paint = () => {
      raf = 0; const el = bar.current; if (!el) return;
      const under = areas.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 26 && r.bottom > 26; });
      el.dataset.on = under?.dataset.theme || 'light'; el.classList.toggle('solid', scrollY > 24);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    queue(); const settle = setTimeout(queue, 400);
    window.addEventListener('scroll', queue, { passive: true });
    const turned = new MutationObserver(queue); areas.forEach((s) => turned.observe(s, { attributeFilter: ['data-theme'] }));
    return () => { turned.disconnect(); cancelAnimationFrame(raf); clearTimeout(settle); window.removeEventListener('scroll', queue); };
  }, []);
  // Racing past ten scenes is a blur: a far section on this page is cut to with a short dissolve.
  const go = (e: React.MouseEvent, key: string) => {
    setOpen(false);
    const to = document.getElementById(key), root = document.documentElement;
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey || isStill() || Math.abs(to.getBoundingClientRect().top - parseFloat(getComputedStyle(to).scrollMarginTop)) < innerHeight * 2) return;
    e.preventDefault();
    const jump = () => { root.style.scrollBehavior = 'auto'; location.hash = key; root.style.scrollBehavior = ''; };
    if (document.startViewTransition) document.startViewTransition(jump); else jump();
  };
  const home = homePath(locale);
  return <header ref={bar} className={'site-header' + (open ? ' open' : '')}>
    <a className="skip-link" href="#content">{t.skip}</a>
    <a className="wordmark" href={home} aria-label={t.home}>MAKE IT BIG</a>
    <button ref={toggle} type="button" className="menu-toggle" aria-label={open ? t.close : t.menu} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>{open ? <X size={24} /> : <Menu size={24} />}</button>
    <div className="header-menu" id="site-menu">
      <nav aria-label={t.menu}>{(['services', 'sectors', 'process', 'contact'] as const).map((key) => <a key={key} href={`${home}#${key}`} onClick={(e) => go(e, key)}>{t.nav[key]}</a>)}</nav>
      <LanguageMenu key={open ? 'menu' : 'bar'} locale={locale} paths={paths} label={t.languages} />
    </div>
    <a className="button header-quote" href={quote || quotePath(locale)}><span className="long">{t.quote}</span><span className="short">{t.quoteShort}</span></a>
  </header>;
}
