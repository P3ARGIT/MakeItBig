/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef } from 'react';
import { diveAt, headAt, isTall } from '@/lib/dive';
import { playFrames } from '@/lib/frames';
import { isStill, showOnFocus, span, watchScene } from '@/lib/scene';

const count = 32, file = (i: number, size: number) => `/visuals/face/${size}-${String(i + 1).padStart(2, '0')}.webp`;

/**
 * Scrolling slides the face off the head. The frames load once the visitor comes near. During the dive into the eye the head
 * already stands behind the opening at the end; it is the same element, so nothing changes hands when the eye is gone.
 */
export default function OpeningFace({ alt, children }: { alt: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), head = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current, surface = canvas.current, box = head.current, hero = el?.parentElement?.previousElementSibling as HTMLElement;
    if (!el || !surface || !box || isStill()) return;
    // A wider margin would load the face together with the eyes.
    const film = playFrames(surface, { count, file, sizes: [640, 1100], near: el.querySelector('.reach')!, margin: innerWidth > 760 ? .6 : .25, onFirst: () => el.classList.add('live') });
    // The face opens in the first part; during the rest the next window slides over it.
    const stop = watchScene(el, (pinned) => { const p = Math.min(1, pinned / .6); el.style.setProperty('--p', p.toFixed(4)); el.style.setProperty('--gone', span(pinned, .55, .78).toFixed(4)); el.classList.toggle('past', pinned === 1); film.show(span(p, .12, .7)); });
    let tall = false, place = [0, 0, 0, 0, 0]; // Its middle from the middle of the screen, the point it grows from, and half a screen.
    const measure = () => {
      const pin = box.parentElement!, { offsetLeft: x, offsetTop: y, offsetWidth: size } = box, [ox, oy] = getComputedStyle(box).transformOrigin.split(' ').map(parseFloat);
      tall = isTall(pin.clientWidth, pin.clientHeight); place = [x + size / 2 - pin.clientWidth / 2, y + size / 2 - pin.clientHeight / 2, ox - size / 2, oy - size / 2, pin.clientHeight / 2];
    };
    measure(); window.addEventListener('resize', measure);
    const wait = watchScene(hero, (scrolled) => {
      const p = diveAt(scrolled), { size, light, own, at } = headAt(p, tall), [x, y, ox, oy, half] = place; el.dataset.theme = p > .5 ? 'dark' : 'light';
      box.style.setProperty('--size', size.toFixed(4)); box.style.setProperty('--light', light.toFixed(3));
      // Growing from the point (ox, oy) moves the middle; what is left takes the head from the opening to its own place.
      box.style.setProperty('--x', (at[0] * half + x * (size * own - 1) - ox * (1 - size)).toFixed(2) + 'px'); box.style.setProperty('--y', (-at[1] * half + y * (size * own - 1) - oy * (1 - size)).toFixed(2) + 'px');
    });
    const unfocus = showOnFocus(el, .5);
    return () => { film.dispose(); stop(); wait(); unfocus(); window.removeEventListener('resize', measure); };
  }, []);
  return <section className="scene face" ref={track} data-theme="dark"><i className="reach" /><div className="pin">
    <div className="face-frames" ref={head}><img src={file(count - 1, 1100)} width={1100} height={1100} alt={alt} loading="lazy" decoding="async" /><img className="face-shut" src={file(0, 1100)} srcSet={`${file(0, 640)} 640w, ${file(0, 1100)} 1100w`} sizes="min(108vh, 100vw)" width={1100} height={1100} alt="" loading="lazy" decoding="async" /><canvas ref={canvas} aria-hidden="true" /></div>
    {children}
  </div></section>;
}
