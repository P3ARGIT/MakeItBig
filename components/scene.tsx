'use client';
import { useEffect, useRef } from 'react';
import { isStill, watchScene } from '@/lib/scene';

/** A section whose styles can use its scroll position: --p while it is pinned, --in while it enters. */
export default function Scene({ className, theme, children, id }: { className: string; theme: 'light' | 'dark'; children: React.ReactNode; id?: string }) {
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || isStill()) return;
    return watchScene(node, (p, enter) => { node.style.setProperty('--p', p.toFixed(4)); node.style.setProperty('--in', enter.toFixed(4)); });
  }, []);
  return <section className={'scene ' + className} ref={el} id={id} data-theme={theme}>{children}</section>;
}
