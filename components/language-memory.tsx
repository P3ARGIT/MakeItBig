'use client';
import { useEffect } from 'react';

/** A visitor who picks a language, anywhere on the page, is not offered another one afterwards (see language-hint.tsx). */
export default function LanguageMemory() {
  useEffect(() => {
    const note = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('a[hreflang]')) return;
      try { sessionStorage.setItem('mib:language', '1'); } catch { /* The hint simply returns next time. */ }
    };
    document.addEventListener('click', note, true); return () => document.removeEventListener('click', note, true);
  }, []);
  return null;
}
