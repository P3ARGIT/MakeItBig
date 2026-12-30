'use client';
import { useEffect, useRef } from 'react';
import { hasWords, isLatin, widest } from '@/lib/headline';
import { isStill } from '@/lib/scene';
import { gather } from '@/lib/type-motion';

type Props = { text: string; lang?: string; /** Grow once when the text comes into view. Without it, the page or the scene drives --big. */ seen?: boolean; /** The last word outgrows the rest. Such a line is long and huge, so it may also break after a hyphen. */ big?: boolean };

/** A headline that can grow from narrow to wide (see app/type.css). The text itself is plain text, one element per word. Other scripts than Latin stand still. */
export default function Headline({ text, lang, seen, big }: Props) {
  const box = useRef<HTMLSpanElement>(null), words = text.replace(big ? /[ -](?![?!:;])/g : / (?![?!:;])/g, '$&\n').split('\n');
  useEffect(() => {
    const el = box.current;
    if (!el || isStill()) return;
    const size = new ResizeObserver(() => gather(el)); size.observe(el);
    let view: IntersectionObserver | undefined;
    // Only what is still off screen waits in its narrow form; nothing already visible jumps back.
    if (seen && el.getBoundingClientRect().top > innerHeight) {
      el.classList.add('wait');
      view = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { el.classList.replace('wait', 'seen'); view?.disconnect(); } }, { rootMargin: '0px 0px -14% 0px' });
      view.observe(el);
    }
    return () => { size.disconnect(); view?.disconnect(); el.classList.remove('wait'); };
  }, [seen]);
  // A long word makes its headline smaller, rather than run off a phone.
  const room = (longest: number) => ({ '--longest': longest }) as React.CSSProperties;
  if (!isLatin(text)) return <span className="still" lang={lang} style={hasWords(text) ? room(widest(text.split(' '))) : undefined}>{text}</span>;
  return <span className="grow" ref={box} lang={lang} style={big ? room(words[words.length - 1].length) : undefined} suppressHydrationWarning>{words.map((part, i) => {
    const word = part.trim();
    return [<span key={i} className={big && i === words.length - 1 ? 'w max' : 'w'} data-w={word} suppressHydrationWarning><span>{word}</span></span>, part.endsWith(' ') && ' '];
  })}</span>;
}
