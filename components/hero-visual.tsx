/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';

const set = (name: string, widths: number[]) => widths.map((w) => `/visuals/${name}-${w}.webp ${w}w`).join(', ');

function Shot({ name, alt, className }: { name: string; alt: string; className: string }) {
  return <picture className={className}>
    <source media="(max-aspect-ratio: 4/5)" srcSet={set(`${name}-tall`, [720, 1080])} sizes="100vw" width={1080} height={1920} />
    <source media="(min-aspect-ratio: 17/10)" srcSet={set(`${name}-pano`, [1200, 1800, 2400])} sizes="max(100vw, 240vh)" width={2400} height={1000} />
    <img src={`/visuals/${name}-1600.webp`} srcSet={set(name, [960, 1600, 2400])} sizes="100vw" width={2400} height={1350} alt={alt} fetchPriority={name === 'head' ? 'high' : 'low'} />
  </picture>;
}

/** The scene stays in place while the page scrolls past; scrolling draws the opened head over the finished one. */
export default function HeroVisual({ alt, insideAlt, children }: { alt: string; insideAlt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - window.innerHeight)));
      const step = (from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));
      el.style.setProperty('--open', String(step(.08, .72)));
      el.style.setProperty('--first', String(1 - step(.04, .22)));
      el.style.setProperty('--second', String(step(.55, .75)));
      el.classList.toggle('opened', p > .2);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, []);
  return <section className="hero" ref={track}><div className="hero-pin">
    <Shot name="head" alt={alt} className="hero-shot" />
    <Shot name="head-inside" alt={insideAlt} className="hero-shot hero-inside" />
    <i className="hero-edge" aria-hidden="true" />
    {children}
  </div></section>;
}
