'use client';
import { useEffect, useRef } from 'react';
import { isStill, setScene, watchScene } from '@/lib/scene';

type Theme = 'light' | 'dark' | 'orange';
type Props = { className: string; theme: Theme; children: React.ReactNode; id?: string; darkUntil?: number };

/** A section whose styles can use its scroll position: --p while it is pinned, --in while it enters, --out while it leaves. */
export default function Scene({ className, theme, children, id, darkUntil = 0 }: Props) {
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || isStill()) return;
    return watchScene(node, (p, enter, leave) => { setScene(node, p, enter, leave); node.dataset.theme = p < darkUntil ? 'dark' : theme; });
  }, [darkUntil, theme]);
  return <section className={'scene ' + className} ref={el} id={id} data-theme={theme}>{children}</section>;
}
