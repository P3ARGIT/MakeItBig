/**
 * Follows a tall section whose first child sticks to the screen. Calls `draw` with 0 when the section
 * reaches the top of the screen and 1 when it is about to leave, and with how far it has come into view.
 * The value trails the scroll position a little, so that a mouse wheel does not make the scene jump.
 */
export function watchScene(el: HTMLElement, draw: (progress: number, enter: number) => void) {
  let raf = 0, shown = -1, last = 0;
  const step = (now: number) => {
    raf = 0;
    const { top, height } = el.getBoundingClientRect(), view = window.innerHeight;
    const goal = Math.min(1, Math.max(0, -top / Math.max(1, height - view))), enter = Math.min(1, Math.max(0, 1 - top / view));
    const blend = shown < 0 ? 1 : 1 - Math.exp(-Math.min(64, now - last) / 90); last = now;
    shown = shown < 0 ? goal : shown + (goal - shown) * blend;
    if (Math.abs(goal - shown) < .0004) shown = goal;
    draw(shown, enter);
    if (shown !== goal) raf = requestAnimationFrame(step);
  };
  const queue = () => { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(step); } };
  queue();
  window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
}

/** 0 before `from`, 1 after `to`, eased in between. */
export const span = (p: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (p - from) / (to - from))); return t * t * (3 - 2 * t); };
export const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
