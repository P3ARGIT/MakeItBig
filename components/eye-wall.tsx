/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef, useState } from 'react';
import type { EyeWall as Wall } from '@/lib/eye-wall';
import { framesAfter, isSaving } from '@/lib/frames';
import { isStill, isTouch, span, watchScene } from '@/lib/scene';

/** Opening scene: the eyes follow the visitor, and scrolling dives through one pupil into the dark. */
export default function EyeWall({ alt, children }: { alt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), [round, setRound] = useState(0);
  useEffect(() => {
    const el = track.current, surface = canvas.current;
    if (!el || !surface || isStill()) return;
    if (isSaving()) { el.classList.add('flat'); return watchScene(el, (p) => { el.style.setProperty('--p', p.toFixed(4)); el.dataset.theme = p > .66 ? 'dark' : 'light'; }); }
    let wall: Wall | null = null, gone = false, away = false, progress = 0;
    const layout = innerWidth / innerHeight < .62 ? 'tall' : 'wide';
    // The layers of lib/eye-wall.ts are fetched meanwhile, before the frames of the next scene.
    const layers = ['white', 'black', 'shut'].map((k) => { const i = new Image(); i.src = `/visuals/${layout === 'tall' ? 'eyes-tall' : 'eyes'}-${k}-${layout === 'tall' ? 1080 : 3000}.webp`; return i.decode(); });
    framesAfter(Promise.allSettled(layers));
    // The title grows first: setting up the drawing would make it stutter.
    const title = Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished));
    void Promise.all([import('@/lib/eye-wall'), title]).then(([{ createEyeWall }]) => createEyeWall(surface, layout)).then((made) => {
      if (gone || away) { made.dispose(); return; }
      wall = made; el.classList.remove('flat'); wall.dive(span(progress, .03, 1)); requestAnimationFrame(() => el.classList.add('live'));
    }).catch(() => el.classList.add('flat'));
    const lost = () => { if (!gone) { el.classList.remove('live'); el.classList.add('flat'); } };
    surface.addEventListener('webglcontextlost', lost);
    const stop = watchScene(el, (p) => {
      progress = p; el.style.setProperty('--p', p.toFixed(4)); el.dataset.theme = p > .66 ? 'dark' : 'light';
      wall?.dive(span(p, .03, 1));
    });
    const look = (e: PointerEvent) => wall?.look(e.clientX, e.clientY);
    // A click or a tap, but not the start of a scroll and not a link.
    const poke = (e: MouseEvent) => { if (!(e.target as Element).closest?.('a, button, input, dialog')) wall?.poke(e.clientX, e.clientY); };
    // A finger that lets go counts as near for a moment longer, so that a tap is answered too.
    const leave = (e: PointerEvent) => { if (e.type === 'pointerleave' || e.pointerType !== 'mouse') wall?.leave(e.pointerType === 'mouse' ? 0 : .9); };
    const page = document.documentElement, ends = ['pointerup', 'pointercancel'] as const; ends.forEach((type) => window.addEventListener(type, leave, { passive: true })); page.addEventListener('pointerleave', leave);
    const seen = new IntersectionObserver(([entry]) => wall?.setActive(entry.isIntersecting)); seen.observe(el);
    // The still picture dives along while the drawing is away.
    const far = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { if (away) setRound((n) => n + 1); return; }
      away = true; wall?.dispose(); wall = null; lost();
    }, { rootMargin: '200% 0px' }); if (isTouch()) far.observe(el);
    window.addEventListener('pointermove', look, { passive: true }); window.addEventListener('pointerdown', look, { passive: true }); window.addEventListener('click', poke);
    return () => { gone = true; stop(); surface.removeEventListener('webglcontextlost', lost); seen.disconnect(); far.disconnect(); wall?.dispose(); window.removeEventListener('pointermove', look); window.removeEventListener('pointerdown', look); window.removeEventListener('click', poke); ends.forEach((type) => window.removeEventListener(type, leave)); page.removeEventListener('pointerleave', leave); };
  }, [round]);
  return <section className="scene hero" ref={track} data-theme="light"><div className="pin">
    <picture>
      <source media="(max-aspect-ratio: 31/50)" srcSet="/visuals/eyes-tall-1080.webp" width={1080} height={1920} />
      <img src="/visuals/eyes-2400.webp" srcSet="/visuals/eyes-1600.webp 1600w, /visuals/eyes-2400.webp 2400w" sizes="max(100vw, 240vh)" width={2400} height={1000} alt={alt} fetchPriority="high" />
    </picture>
    <canvas key={round} ref={canvas} aria-hidden="true" />
    {children}
  </div></section>;
}
