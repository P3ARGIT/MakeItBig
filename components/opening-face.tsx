/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';
import { playFrames } from '@/lib/frames';
import { isStill, showOnFocus, span, watchScene } from '@/lib/scene';

const count = 32, file = (i: number, size: number) => `/visuals/face/${size}-${String(i + 1).padStart(2, '0')}.webp`;

/** Scrolling slides the face off the head. The frames load once the visitor comes near. */
export default function OpeningFace({ alt, children }: { alt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = track.current, surface = canvas.current;
    if (!el || !surface || isStill()) return;
    // The face starts under the last screen of the eyes, so a wider margin would load it together with them.
    const film = playFrames(surface, { count, file, sizes: [640, 1100], near: el, margin: innerWidth > 760 ? .6 : .25, onFirst: () => el.classList.add('live') });
    // The face opens in the first part; during the rest the next window slides over it.
    const stop = watchScene(el, (pinned) => { const p = Math.min(1, pinned / .6); el.style.setProperty('--p', p.toFixed(4)); el.style.setProperty('--gone', span(pinned, .55, .78).toFixed(4)); el.classList.toggle('past', pinned === 1); film.show(span(p, .12, .7)); });
    const unfocus = showOnFocus(el, .5);
    return () => { film.dispose(); stop(); unfocus(); };
  }, []);
  return <section className="scene face" ref={track} data-theme="dark"><div className="pin">
    <div className="face-frames"><img src={file(count - 1, 1100)} width={1100} height={1100} alt={alt} loading="lazy" decoding="async" /><canvas ref={canvas} aria-hidden="true" /></div>
    {children}
  </div></section>;
}
