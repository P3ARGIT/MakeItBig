'use client';
import { useEffect, useRef, useState } from 'react';
import type { FormScene, Stage } from '@/lib/form-scene';
import { isStill, isTouch, setScene, watchScene } from '@/lib/scene';
import { isLatin, sentences, widest } from '@/lib/headline';
import type { ViewerCopy } from '@/lib/site-copy';

const stages: Stage[] = ['points', 'mesh', 'cad', 'final'], rests = [.04, .33, .59, .9], borders = [0, .2, .46, .72];

/** One model, from scan to finished sculpture. Scrolling moves the cut; the buttons scroll to a stage. */
export default function FormViewer({ t }: { t: ViewerCopy }) {
  const words = sentences(t.processTitle);
  // The buttons carry the same four words as the headline, so one step has one name.
  const names = words.length === stages.length ? words.map((w) => w.replace(/[\s.!?…。！？।]+$/u, '')) : stages.map((s) => t.viewerStages[s]);
  const track = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null), scene = useRef<FormScene | null>(null), quiet = useRef(false);
  const [stage, setStage] = useState(0), [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = track.current, host = box.current;
    if (!el || !host) return;
    quiet.current = isStill();
    let gone = false, loading = false, away = false, progress = quiet.current ? 1 : 0;
    const place = (p: number) => {
      progress = p; scene.current?.setProgress(p);
      setStage(p < borders[1] ? 0 : p < borders[2] ? 1 : p < borders[3] ? 2 : 3);
    };
    const stop = quiet.current ? (place(1), () => {}) : watchScene(el, (p, enter, leave) => { setScene(el, p, enter, leave); place(p); });
    // three.js is only fetched when a visitor gets near this section.
    const warm = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { warm.disconnect(); void import('@/lib/form-scene').catch(() => {}); } }, { rootMargin: '150% 0px' }); warm.observe(el);
    const near = new IntersectionObserver(([entry]) => {
      scene.current?.setActive(entry.isIntersecting);
      away = !entry.isIntersecting && isTouch();
      if (away && scene.current) { scene.current.dispose(); scene.current = null; loading = false; }
      if (!entry.isIntersecting || loading) return;
      loading = true;
      void import('@/lib/form-scene').then(({ createFormScene }) => createFormScene(host, quiet.current)).then((made) => {
        if (gone || away) { made.dispose(); loading = false; return; }
        scene.current = made; made.setProgress(progress);
      }).catch(() => setFailed(true));
    }, { rootMargin: isTouch() ? '40% 0px' : '100% 0px' });
    near.observe(el);
    return () => { gone = true; stop(); warm.disconnect(); near.disconnect(); scene.current?.dispose(); scene.current = null; };
  }, []);

  const pick = (i: number) => {
    const el = track.current; if (!el) return;
    if (quiet.current) { scene.current?.setProgress(rests[i]); setStage(i); return; }
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + rests[i] * (el.offsetHeight - innerHeight), behavior: 'smooth' });
  };
  return <section className="scene making" id="process" ref={track} data-theme="dark" aria-labelledby="making-title"><div className="pin">
    <h2 id="making-title" className="sr-only">{t.processTitle}</h2>
    <div className="making-words" aria-hidden="true" style={{ '--letters': widest(words) } as React.CSSProperties}>{words.map((w, i) => <span key={w} className={(isLatin(w) ? '' : 'still-word ') + (i === stage ? 'on' : i < stage ? 'past' : '')}>{w}</span>)}</div>
    <div className="viewer-stage" ref={box} role="img" tabIndex={0} aria-label={t.viewerLabel} onKeyDown={(e) => {
      // Up and down alone keep scrolling the page.
      const d = ({ ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ...(e.shiftKey && { ArrowUp: [0, -.25], ArrowDown: [0, .25] }) } as Record<string, [number, number]>)[e.key];
      if (d) { e.preventDefault(); scene.current?.turn(...d); }
    }} />
    {failed && <p className="viewer-fail" role="status">{t.viewerFail}</p>}
    <fieldset className="viewer-stages" style={{ '--i': stage } as React.CSSProperties}><legend>{t.viewerStage}</legend>{stages.map((s, i) => <button type="button" key={s} aria-pressed={stage === i} onClick={() => pick(i)}>{names[i]}</button>)}</fieldset>
  </div></section>;
}
