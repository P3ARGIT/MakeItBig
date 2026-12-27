/* oxlint-disable next/no-img-element, jsx-a11y/prefer-tag-over-role */
'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { isTouch } from '@/lib/scene';
import { isOn, listen, toggleSound } from '@/lib/sound';
import type { ArmPlay } from '@/lib/arm-play';
import type { ArmCopy } from '@/lib/site-copy';

/** The arm of the homepage: scrolling powers it up, a pointer or finger plays it. Everything that does so comes when it is one screen away. */
export default function Arm({ alt, t }: { alt: string; t: ArmCopy }) {
  const box = useRef<HTMLDivElement>(null), area = useRef<HTMLDivElement>(null), paper = useRef<HTMLCanvasElement>(null), off = useRef<HTMLImageElement>(null), arm = useRef<ArmPlay | null>(null);
  const on = useSyncExternalStore(listen, isOn, () => false), [at, setAt] = useState(1), [turn, setTurn] = useState(0);
  useEffect(() => {
    let gone = false, asked = false;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { if (arm.current && isTouch()) setTurn((n) => n + 1); return; }
      if (asked) return;
      asked = true;
      void import('@/lib/arm-play').then(({ playArm }) => { if (!gone) arm.current = playArm({ box: box.current!, area: area.current!, paper: paper.current!, off: off.current!, onWalk: setAt }); });
    }, { rootMargin: isTouch() ? '50% 0px' : '100% 0px' });
    near.observe(area.current!);
    // A phone that is turned gets the other picture, and starts again on a fresh canvas.
    const shape = matchMedia('(max-aspect-ratio: 31/50)'), other = () => setTurn((n) => n + 1); shape.addEventListener('change', other);
    return () => { gone = true; near.disconnect(); shape.removeEventListener('change', other); arm.current?.dispose(); arm.current = null; };
  }, [turn]);
  return <>
    <div className="stage" ref={box}>
      <picture><source media="(max-aspect-ratio: 31/50)" srcSet="/visuals/arm/tall-poster-1080.webp" width={1080} height={1920} />
        <img src="/visuals/arm/wide-poster-2400.webp" srcSet="/visuals/arm/wide-poster-1200.webp 1200w, /visuals/arm/wide-poster-2400.webp 2400w" sizes="max(100vw, 178vh)" width={2400} height={1350} alt={alt} loading="lazy" decoding="async" /></picture>
      <img className="arm-off" ref={off} alt="" /><canvas key={turn} ref={paper} aria-hidden="true" />
    </div>
    <div className="arm-touch" ref={area} role="slider" tabIndex={0} aria-label={t.armLabel} aria-valuemin={1} aria-valuemax={90} aria-valuenow={at} onKeyDown={(e) => { if (!e.altKey && !e.ctrlKey && !e.metaKey && arm.current?.press(e.key)) e.preventDefault(); }} />
    <button type="button" className="arm-sound" data-on={on} onClick={() => toggleSound()}>{on ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<span>{on ? t.soundOn : t.soundOff}</span></button>
  </>;
}
