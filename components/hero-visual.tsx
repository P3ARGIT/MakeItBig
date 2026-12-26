/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';

const set = (name: string) => [960, 1600, 2400].map((w) => `/visuals/${name}-${w}.webp ${w}w`).join(', ');
const sizes = '(max-width: 760px) 150vw, 100vw';

/** Two renders from one camera. The opened head closes once on load, then follows the pointer as a lens. */
export default function HeroVisual({ alt }: { alt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current, area = el?.parentElement;
    if (!el || !area) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        // Keep the lens off the text column, where it would hurt legibility.
        const active = !(e.target as HTMLElement).closest('.hero-copy') && e.clientX - r.left > r.width * .36;
        el.style.setProperty('--x', `${e.clientX - r.left}px`);
        el.style.setProperty('--y', `${e.clientY - r.top}px`);
        el.classList.toggle('lens', active);
      });
    };
    const leave = () => { cancelAnimationFrame(raf); el.classList.remove('lens'); };
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    return () => { leave(); area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave); };
  }, []);
  return <div className="hero-visual" ref={frame}>
    <img src="/visuals/head-1600.webp" srcSet={set('head')} sizes={sizes} width={2400} height={1350} alt={alt} fetchPriority="high" />
    <img className="hero-wire" src="/visuals/head-inside-1600.webp" srcSet={set('head-inside')} sizes={sizes} width={2400} height={1350} alt="" aria-hidden="true" />
  </div>;
}
