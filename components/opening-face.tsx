/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';
import { diveAt, headAt, pathOf } from '@/lib/dive';
import { playFrames } from '@/lib/frames';
import { isStill, showOnFocus, span, watchScene } from '@/lib/scene';

const count = 32, file = (i: number, size: number) => `/visuals/face/${size}-${String(i + 1).padStart(2, '0')}.webp`;

/**
 * Scrolling slides the face off the head. The frames load once the visitor comes near. During the dive into the eye the head
 * already stands behind the end of the passage; it is the same element, so nothing changes hands when the eye is gone.
 */
export default function OpeningFace({ alt, children }: { alt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), head = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current, surface = canvas.current, box = head.current, hero = el?.parentElement?.previousElementSibling as HTMLElement;
    if (!el || !surface || !box || isStill()) return;
    // A wider margin would load the face together with the eyes.
    const film = playFrames(surface, { count, file, sizes: [640, 1100, 1650], near: el.querySelector('.reach')!, margin: innerWidth > 760 ? .6 : .25, onFirst: () => el.classList.add('live') });
    // The face opens in the first part; during the rest the next window slides over it.
    const stop = watchScene(el, (pinned) => { const p = Math.min(1, pinned / .6); el.style.setProperty('--p', p.toFixed(4)); el.style.setProperty('--gone', span(pinned, .55, .78).toFixed(4)); el.classList.toggle('past', pinned === 1); film.show(span(p, .12, .7)); });
    let path = pathOf(1, 1), own = [0, 0, 0, 0, 0, 1, 1]; // Its middle from the middle of the screen, the point it grows from, its width, and the screen.
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = box.parentElement!, { offsetLeft: x, offsetTop: y, offsetWidth: size } = box, [ox, oy] = getComputedStyle(box).transformOrigin.split(' ').map(parseFloat);
      path = pathOf(w, h); own = [x + size / 2 - w / 2, y + size / 2 - h / 2, ox - size / 2, oy - size / 2, size, w, h];
    };
    measure(); window.addEventListener('resize', measure);
    const wait = watchScene(hero, (scrolled) => {
      const p = diveAt(scrolled), [x, y, ox, oy, width, w, h] = own, head = headAt(path, p, w, h), size = 1 + (Math.min(1, head.side / width) - 1) * (1 - head.own); el.dataset.theme = p > .33 ? 'dark' : 'light';
      box.style.setProperty('--size', size.toFixed(4)); box.style.setProperty('--light', head.light.toFixed(3));
      // Growing from the point (ox, oy) moves the middle; what is left takes the head from the end of the passage to its own place.
      box.style.setProperty('--x', ((head.x - x) * (1 - head.own) - ox * (1 - size)).toFixed(2) + 'px'); box.style.setProperty('--y', ((head.y - y) * (1 - head.own) - oy * (1 - size)).toFixed(2) + 'px');
    });
    const unfocus = showOnFocus(el, .5);
    return () => { film.dispose(); stop(); wait(); unfocus(); window.removeEventListener('resize', measure); };
  }, []);
  return <section className="scene face" ref={track} data-theme="dark"><i className="reach" /><div className="pin">
    <div className="face-frames" ref={head}><img src={file(count - 1, 1100)} width={1100} height={1100} alt={alt} loading="lazy" decoding="async" fetchPriority="low" /><img className="face-shut" src={file(0, 1100)} srcSet={`${file(0, 640)} 640w, ${file(0, 1100)} 1100w, ${file(0, 1650)} 1650w`} sizes="min(108vh, 100vw)" width={1100} height={1100} alt="" loading="lazy" decoding="async" fetchPriority="low" /><canvas ref={canvas} aria-hidden="true" /></div>
    {children}
  </div></section>;
}
