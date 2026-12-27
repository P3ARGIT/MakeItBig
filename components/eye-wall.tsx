/* oxlint-disable next/no-img-element */
'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { diveAt } from '@/lib/dive';
import type { EyePlay } from '@/lib/eye-play';
import type { Spot } from '@/lib/eye-wall';
import { framesAfter, isSaving } from '@/lib/frames';
import { isStill, isTouch, watchScene } from '@/lib/scene';
import { isOn, listen, toggleSound } from '@/lib/sound';
import { playTunnel } from '@/lib/tunnel';
import type { ArmCopy } from '@/lib/site-copy';

type Props = { alt: string; t: Pick<ArmCopy, 'soundOn' | 'soundOff'>; children: React.ReactNode };
/** Opening scene: the eyes follow the visitor and answer a touch, and scrolling travels through one pupil and an orange passage to the head of the next scene. */
export default function EyeWall({ alt, t, children }: Props) {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), passage = useRef<HTMLCanvasElement>(null), play = useRef<EyePlay | null>(null), [round, setRound] = useState(0);
  const on = useSyncExternalStore(listen, isOn, () => false), [live, setLive] = useState(false), [spot, setSpot] = useState<Spot>();
  useEffect(() => {
    const el = track.current, surface = canvas.current, film = passage.current;
    if (!el || !surface || !film || isStill()) return;
    // From the first scroll on the still picture dives along under the drawing, which can come late or go away. Halfway the
    // screen opens for the head, that waits in place behind it (components/opening-face.tsx).
    const show = (p: number) => {
      const zoom = diveAt(p); el.style.setProperty('--p', p.toFixed(4)); el.dataset.theme = zoom > .33 ? 'dark' : 'light';
      el.classList.toggle('flat', p > 0); el.classList.toggle('open', zoom > .48); el.classList.toggle('done', p === 1);
    };
    if (isSaving()) return watchScene(el, show);
    const pin = surface.parentElement!; let early: PointerEvent | undefined, gone = false, away = false, progress = 0;
    const layout = innerWidth / innerHeight < .62 ? 'tall' : 'wide';
    // The layers of lib/eye-wall.ts are fetched meanwhile, before the frames of the next scene.
    const layers = ['white', 'black', 'shut'].map((k) => { const i = new Image(); i.src = `/visuals/${layout === 'tall' ? 'eyes-tall' : 'eyes'}-${k}-${layout === 'tall' ? 1080 : 3000}.webp`; return i.decode(); });
    framesAfter(Promise.allSettled(layers));
    // The title grows first: setting up the drawing would make it stutter.
    const title = Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished));
    const wall = Promise.all([import('@/lib/eye-play'), title]).then(([{ playEyes }]) => playEyes(pin, surface, layout)).then((made) => {
      if (gone || away) { made.dispose(); return; }
      play.current = made; made.follow((hole) => tunnel.fit(hole)); dive(progress); requestAnimationFrame(() => el.classList.add('live')); setLive(true); setSpot(made.walk(0));
      if (early) made.tap(early);
    }).catch(() => {});
    // The passage behind the pupil is fetched once the eyes are there.
    const tunnel = playTunnel(film, wall);
    // The last tap that comes too early is answered as soon as the wall is there.
    const soon = (e: Event) => { early = e as PointerEvent; }; pin.addEventListener('click', soon);
    const dive = (p: number) => play.current?.dive(p, diveAt(p));
    const lost = () => { play.current?.dispose(); play.current = null; tunnel.fit(); if (!gone) { el.classList.remove('live'); setLive(false); } };
    surface.addEventListener('webglcontextlost', lost);
    const stop = watchScene(el, (p) => {
      progress = p; show(p); el.toggleAttribute('data-gone', p > .1); dive(p); tunnel.show(diveAt(p));
    });
    const seen = new IntersectionObserver(([entry]) => play.current?.setActive(entry.isIntersecting)); seen.observe(el);
    const far = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { if (away) setRound((n) => n + 1); return; }
      away = true; lost();
    }, { rootMargin: '200% 0px' }); if (isTouch()) far.observe(el);
    // The button of the keyboard stays on its eye.
    const place = () => { if (play.current) setSpot(play.current.walk(0)); }; window.addEventListener('resize', place);
    // A phone that is turned gets the pictures of the other shape.
    const shape = matchMedia('(max-aspect-ratio: 31/50)'), turn = () => { setLive(false); el.classList.remove('live'); setRound((n) => n + 1); }; shape.addEventListener('change', turn);
    return () => { gone = true; stop(); tunnel.dispose(); surface.removeEventListener('webglcontextlost', lost); pin.removeEventListener('click', soon); window.removeEventListener('resize', place); shape.removeEventListener('change', turn); seen.disconnect(); far.disconnect(); play.current?.dispose(); play.current = null; setLive(false); };
  }, [round]);
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setSpot(play.current?.walk(by)); }
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  };
  return <section className="scene hero" ref={track} data-theme="light"><i className="reach" /><div className="pin">
    <picture>
      <source media="(max-aspect-ratio: 31/50)" srcSet="/visuals/eyes-tall-1080.webp" width={1080} height={1920} />
      <img src="/visuals/eyes-2400.webp" srcSet="/visuals/eyes-1600.webp 1600w, /visuals/eyes-2400.webp 2400w" sizes="max(100vw, 240vh)" width={2400} height={1000} alt={live ? '' : alt} fetchPriority="high" />
    </picture>
    <canvas key={`passage${round}`} className="passage" ref={passage} aria-hidden="true" />
    <canvas key={round} ref={canvas} aria-hidden="true" />
    {live && <button type="button" className="eye-key" aria-label={alt} style={spot && { left: spot.x, top: spot.y, width: spot.r * 2 }} onFocus={() => setSpot(play.current?.walk(0))} onKeyDown={keys} onClick={() => play.current?.press()} />}
    {children}
    {live && <button type="button" className="eyes-sound" data-on={on} onClick={() => { if (toggleSound(.2)) void play.current?.greet(); }}>{on ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<span className="sr-only">{on ? t.soundOn : t.soundOff}</span></button>}
  </div></section>;
}
