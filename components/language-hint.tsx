'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { homePath, type Locale } from '@/lib/services';

const text = { nl: ['Deze site is er ook in het Nederlands.', 'Naar het Nederlands', 'Sluiten'], fr: ['Ce site existe aussi en français.', 'Passer au français', 'Fermer'], en: ['This site is also available in English.', 'Switch to English', 'Close'] };

/** Suggests the visitor's own language. It never redirects, so crawlers and shared links keep working. */
export default function LanguageHint({ locale }: { locale: Locale }) {
  const [other, setOther] = useState<Locale | null>(null);
  useEffect(() => {
    try { if (sessionStorage.getItem('mib:language')) return; } catch { return; }
    const wanted = navigator.languages.map((l) => l.slice(0, 2)).find((l): l is Locale => l in text);
    // oxlint-disable-next-line react/react-compiler -- The browser language is unknown while rendering on the server
    if (wanted && wanted !== locale) setOther(wanted);
  }, [locale]);
  if (!other) return null;
  const done = () => { try { sessionStorage.setItem('mib:language', '1'); } catch { /* The hint simply returns next time. */ } setOther(null); };
  return <aside className="language-hint" lang={other}><p>{text[other][0]}</p><a href={homePath(other)} onClick={done}>{text[other][1]}</a><button type="button" aria-label={text[other][2]} onClick={done}><X size={18} /></button></aside>;
}
