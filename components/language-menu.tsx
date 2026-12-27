'use client';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { isSource, language, languages, matchLanguage, sourceLocales, type Locale } from '@/lib/languages';
import { pathIn, type Paths } from '@/lib/paths';

/** Three columns: west and middle, north to south, far east. A language without a place here comes first. */
const order: string[] = ['de', 'es', 'it', 'pt', 'pl', 'uk', 'cs', 'ro', 'hu', 'sv', 'da', 'nb', 'fi', 'el', 'ru', 'tr', 'ar', 'he', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'th', 'vi', 'id', 'ms', 'hi'];
const others = languages.filter((l) => !isSource(l.code)).sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));
const flagOf = (code: Locale) => `/flags/${language(code).flag}.svg`;
const isWide = () => matchMedia('(min-width: 901px)').matches;
/** Letters without their marks, so that C finds Čeština. */
const bare = (s: string) => s.normalize('NFD').toLowerCase();

/**
 * One flag in the bar, that of this page. Behind it a sheet with every language: real links in a list, with the giant flag of the name
 * under the mouse or the focus next to one small person. Under 900 px the same markup is a row that unfolds in the menu.
 */
export default function LanguageMenu({ locale, paths, label }: { locale: Locale; paths: Paths; label: string }) {
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), timer = useRef(0), openedAt = useRef(0), pinned = useRef(false);
  const [open, setOpen] = useState(false), [own, setOwn] = useState<Locale>();
  // The last flags shown, newest on top: each fades in over the one before.
  const [flags, setFlags] = useState<{ n: number; code: Locale }[]>([{ n: 0, code: locale }]);
  const show = (code: Locale) => setFlags((list) => (list.at(-1)!.code === code ? list : [...list.slice(-2), { n: list.at(-1)!.n + 1, code }]));

  const unfold = () => { clearTimeout(timer.current); openedAt.current = performance.now(); setOwn(navigator.languages.map(matchLanguage).find(Boolean)); show(locale); setOpen(true); };
  const shut = () => { clearTimeout(timer.current); pinned.current = false; setOpen(false); };
  const enter = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse' || !isWide()) return; clearTimeout(timer.current); if (!open) timer.current = window.setTimeout(unfold, 100); };
  const leave = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse' || !isWide()) return; clearTimeout(timer.current); if (!pinned.current) timer.current = window.setTimeout(shut, 280); };
  // A click right after the hover opened the sheet means the same thing: it stays.
  const press = () => { if (open && (pinned.current || performance.now() - openedAt.current > 400)) return shut(); pinned.current = true; if (!open) unfold(); };

  const keys = (e: React.KeyboardEvent) => {
    const links = [...box.current!.querySelectorAll<HTMLAnchorElement>('li a')], at = document.activeElement as HTMLElement, inside = at !== button.current;
    if (!inside) {
      if (e.key === 'ArrowDown') { e.preventDefault(); pinned.current = true; flushSync(unfold); links.find((l) => l.ariaCurrent)?.focus(); }
      return;
    }
    let to: HTMLElement | undefined;
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (way) {
      // The nearest name in that direction, as the eye sees it: also right for two columns and from right to left.
      const spot = (el: Element) => { const r = el.getBoundingClientRect(); return [getComputedStyle(el).direction === 'rtl' ? r.right : r.left, r.top + r.height / 2]; }, [x, y] = spot(at); let best = Infinity;
      for (const l of links) { const [a, b] = spot(l), dx = a - x, dy = b - y, along = dx * way[0] + dy * way[1], far = along + 3 * Math.abs(dx * way[1] + dy * way[0]); if (along > 4 && far < best) { best = far; to = l; } }
      if (!to && way[1] < 0) to = button.current!;
    } else if (e.key === 'Home') to = links[0];
    else if (e.key === 'End') to = links.at(-1);
    else if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const i = links.indexOf(at as HTMLAnchorElement) + 1, english = new Intl.DisplayNames(['en'], { type: 'language' });
      to = [...links.slice(i), ...links.slice(0, i)].find((l) => [l.textContent!, english.of(l.lang)!].some((name) => (' ' + bare(name)).includes(' ' + bare(e.key))));
    } else return;
    e.preventDefault(); to?.focus();
  };

  useEffect(() => {
    if (!open) return;
    for (const l of languages) new Image().src = flagOf(l.code);
    if (!isWide()) box.current!.scrollIntoView({ block: 'start' });
    const from = scrollY;
    const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); if (box.current!.contains(document.activeElement)) button.current!.focus(); shut(); };
    const onDown = (e: PointerEvent) => { if (isWide() && !box.current!.contains(e.target as Node)) shut(); };
    const onScroll = () => { if (isWide() && !pinned.current && Math.abs(scrollY - from) > 80) shut(); };
    window.addEventListener('keydown', onKey, true); document.addEventListener('pointerdown', onDown); window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onDown); window.removeEventListener('scroll', onScroll); };
  }, [open]);
  useEffect(() => {
    // Whoever picks a language here or in the footer is not offered another one on the next page.
    const chosen = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[hreflang]')) try { sessionStorage.setItem('mib:language', '1'); } catch { /* The suggestion simply returns. */ } };
    document.addEventListener('click', chosen);
    return () => { clearTimeout(timer.current); document.removeEventListener('click', chosen); };
  }, []);

  const link = (code: Locale, more?: React.ReactNode) => <a href={pathIn(paths, code)} hrefLang={code} lang={code} aria-current={code === locale ? 'true' : undefined} onPointerEnter={() => show(code)} onFocus={() => show(code)}><bdi>{language(code).name}</bdi>{more}</a>;
  const scene = <><span className="giant">{flags.map(({ n, code }) => <img key={n} src={flagOf(code)} alt="" loading="lazy" />)}</span><svg viewBox="0 0 40 120"><path d="M20 1c4.300 0 7 3.600 7 8.200 0 3.500-1.500 6.600-3.700 8v3c0 1 .7 1.600 2 1.900l4 1.100c2.900.8 4.300 2.900 4.600 6.100l1.900 26.500c.1 3.500-.2 8.200-1 10.500-.4 1.300-2.300 1.200-2.500-.2-.3-2.600.1-7-.2-9.500L29.900 41l-.4 14.500 1.100 13-1.800 24.300.3 19.700c.1 1.800 2.900 2.800 3.200 4.500.1.700-.5 1-1.200 1h-6.500c-.9 0-1.300-.5-1.300-1.300L22.600 93l-1.700-23h-1.800l-1.700 23-.7 23.700c0 .8-.4 1.300-1.300 1.300H8.900c-.7 0-1.300-.3-1.200-1 .3-1.700 3.100-2.700 3.200-4.500l.3-19.700-1.800-24.300 1.100-13-.4-14.500-2.200 15.600c-.3 2.500.1 6.900-.2 9.500-.2 1.400-2.100 1.500-2.500.2-.8-2.300-1.100-7-1-10.500L6.100 29.300c.3-3.200 1.700-5.300 4.600-6.100l4-1.100c1.300-.3 2-.9 2-1.900v-3c-2.200-1.400-3.700-4.500-3.700-8C13 4.600 15.700 1 20 1z" /></svg></>;
  return <div ref={box} className="language" data-open={open || undefined} onPointerEnter={enter} onPointerLeave={leave} onKeyDown={keys} onBlur={(e) => { if (e.relatedTarget && isWide() && !e.currentTarget.contains(e.relatedTarget)) shut(); }}>
    <button ref={button} type="button" aria-label={`${label}: ${language(locale).name}`} aria-expanded={open} aria-controls="languages" onClick={press}><img src={flagOf(locale)} alt="" width="27" height="18" /><span>{language(locale).name}</span><ChevronRight aria-hidden="true" /></button>
    <nav id="languages" aria-label={label} onPointerLeave={() => show(locale)}>
      <div className="flag-stage" aria-hidden="true">{scene}<div>{scene}</div></div>
      <div className="names">
        <ul className="names-first">{sourceLocales.map((code) => <li key={code}>{link(code)}</li>)}</ul>
        {own && own !== locale && !isSource(own) && <p>{link(own, <ChevronRight aria-hidden="true" />)}</p>}
        <ul>{others.map(({ code }) => <li key={code}>{link(code)}</li>)}</ul>
      </div>
    </nav>
  </div>;
}
