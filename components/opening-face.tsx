/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';
import { isStill, span, watchScene } from '@/lib/scene';

const count = 32, file = (i: number, size: number) => `/visuals/face/${size}-${String(i + 1).padStart(2, '0')}.webp`;

/** Scrolling slides the face off the head. The frames load once the visitor comes near. */
export default function OpeningFace({ alt, children }: { alt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = track.current, surface = canvas.current, pen = surface?.getContext('2d');
    if (!el || !surface || !pen || isStill()) return;
    const size = Math.min(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 900 ? 640 : 1100, frames: HTMLImageElement[] = [];
    let at = 0, drawn = -1, stop = () => {};
    surface.width = surface.height = size;
    const draw = () => {
      // The nearest frame that has arrived stands in for one that is still loading.
      let best = -1; frames.forEach((f, i) => { if (f.complete && f.naturalWidth && (best < 0 || Math.abs(i - at) < Math.abs(best - at))) best = i; });
      if (best < 0 || best === drawn) return;
      drawn = best; pen.drawImage(frames[best], 0, 0, size, size); el.classList.add('live');
    };
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!frames[i]) { const f = new Image(); f.onload = draw; f.src = file(i, size); frames[i] = f; }
    }, { rootMargin: '150% 0px' });
    near.observe(el);
    // The face opens in the first part; during the rest the next window slides over it.
    stop = watchScene(el, (pinned) => { const p = Math.min(1, pinned / .6); el.style.setProperty('--p', p.toFixed(4)); el.style.setProperty('--gone', span(pinned, .55, .78).toFixed(4)); el.classList.toggle('past', pinned === 1); at = Math.round(span(p, .12, .7) * (count - 1)); draw(); });
    return () => { near.disconnect(); stop(); };
  }, []);
  return <section className="scene face" ref={track} data-theme="dark"><div className="pin">
    <div className="face-frames"><img src={file(count - 1, 1100)} width={1100} height={1100} alt={alt} loading="lazy" decoding="async" /><canvas ref={canvas} aria-hidden="true" /></div>
    {children}
  </div></section>;
}
