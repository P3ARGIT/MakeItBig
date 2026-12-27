import { useEffect, useRef } from 'react';

/** While a full-screen menu is open, the page behind it does not scroll and cannot be reached with Tab. Escape returns to the button. */
export function useClosedRoom(open: boolean, close: () => void) {
  const button = useRef<HTMLButtonElement>(null), latest = useRef(close);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    // The menu only fills the screen on a narrow window. On a wider one there is nothing to close off.
    const wide = matchMedia('(min-width: 901px)');
    if (!open || wide.matches) return;
    const behind = [...document.querySelectorAll<HTMLElement>('main, .site-footer, .language-hint')].filter((el) => !el.inert), root = document.documentElement;
    const shut = () => latest.current();
    // A popover inside the menu may use Escape first.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { shut(); button.current?.focus(); } };
    behind.forEach((el) => { el.inert = true; }); root.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey); wide.addEventListener('change', shut);
    return () => {
      behind.forEach((el) => { el.inert = false; }); root.style.overflow = '';
      window.removeEventListener('keydown', onKey); wide.removeEventListener('change', shut);
    };
  }, [open]);
  return button;
}
