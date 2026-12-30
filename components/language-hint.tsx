'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { language, matchLanguage, type Locale } from '@/lib/languages';
import { homePath } from '@/lib/paths';

/** Suggests the visitor's own language. It never redirects, so crawlers and shared links keep working. */
export default function LanguageHint({ locale }: { locale: Locale }) {
  const [hint, setHint] = useState<{ to: Locale; text: string[] } | null>(null);
  useEffect(() => {
    try { if (sessionStorage.getItem('mib:language')) return; } catch { return; }
    const to = navigator.languages.map(matchLanguage).find(Boolean);
    let here = true;
    if (to && to !== locale) void import('@/lib/languages-hint').then(({ hints }) => { if (here) setHint({ to, text: hints[to] }); }).catch(() => {});
    return () => { here = false; };
  }, [locale]);
  const done = () => { try { sessionStorage.setItem('mib:language', '1'); } catch { /* The hint simply returns next time. */ } setHint(null); };
  const shown = !!hint;
  useEffect(() => {
    if (!shown) return;
    // A visitor who scrolls on has seen the offer. It then leaves, so it never sits on top of the buttons further down.
    const leave = () => { if (scrollY > innerHeight * .6 && !document.activeElement?.closest('.language-hint')) done(); };
    addEventListener('scroll', leave, { passive: true });
    return () => removeEventListener('scroll', leave);
  }, [shown]);
  if (!hint) return null;
  const { to, text } = hint;
  return <aside className="language-hint tongue" lang={to} dir={language(to).dir}><p>{text[0]}</p><a href={homePath(to)} onClick={done}>{text[1]}</a><button type="button" aria-label={text[2]} onClick={done}><X size={18} /></button></aside>;
}
