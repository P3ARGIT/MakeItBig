'use client';
import { useEffect, useRef, useState } from 'react';
import type { FormScene, Stage } from '@/lib/form-scene';
import type { Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

const stages: Stage[] = ['points', 'mesh', 'cad', 'final'];

export default function FormViewer({ locale }: { locale: Locale }) {
  const t = siteCopy[locale];
  const box = useRef<HTMLDivElement>(null), scene = useRef<FormScene | null>(null), touched = useRef(false);
  const [stage, setStage] = useState<Stage>('final'), [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let gone = false, timer = 0, loading = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // three.js is only fetched when a visitor gets near this section.
    const observer = new IntersectionObserver(([entry]) => {
      scene.current?.setActive(entry.isIntersecting);
      if (!entry.isIntersecting || loading) return;
      loading = true;
      const first: Stage = still ? 'final' : 'points';
      void import('@/lib/form-scene').then(({ createFormScene }) => createFormScene(el, first, still)).then((made) => {
        if (gone) { made.dispose(); return; }
        scene.current = made;
        setStage(first);
        let i = 0;
        const play = () => {
          if (touched.current || ++i >= stages.length) return;
          scene.current?.setStage(stages[i]); setStage(stages[i]);
          timer = window.setTimeout(play, 2600);
        };
        if (!still) timer = window.setTimeout(play, 1800);
      }).catch(() => setFailed(true));
    }, { rootMargin: '200px' });
    observer.observe(el);
    return () => { gone = true; clearTimeout(timer); observer.disconnect(); scene.current?.dispose(); scene.current = null; };
  }, []);

  const pick = (next: Stage) => { touched.current = true; setStage(next); scene.current?.setStage(next); };
  return <section className="tile wide dark viewer" aria-labelledby="viewer-title">
    <div className="viewer-stage" ref={box} role="img" tabIndex={0} aria-label={t.viewerLabel} onKeyDown={(e) => {
      const d = ({ ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] } as Record<string, [number, number]>)[e.key];
      if (d) { e.preventDefault(); scene.current?.turn(...d); }
    }} />
    <div className="tile-copy"><h2 id="viewer-title">{t.viewerTitle}</h2>{failed && <p role="status">{t.viewerFail}</p>}</div>
    <fieldset className="viewer-stages"><legend>{t.viewerStage}</legend>{stages.map((s) => <button type="button" key={s} aria-pressed={stage === s} onClick={() => pick(s)}>{t.viewerStages[s]}</button>)}</fieldset>
  </section>;
}
