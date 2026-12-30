type Draw = (progress: number, enter: number, leave: number) => void;
type Watched = { el: HTMLElement; draw: Draw; top: number; shown: number; goal: number; enter: number; leave: number };
const scenes = new Set<Watched>(), unit = (v: number) => Math.min(1, Math.max(0, v));
let raf = 0, last = 0, lag = 0;

/** One frame for all scenes: first measure, then draw only what changed. */
function step(now: number) {
  raf = 0;
  const view = window.innerHeight, blend = lag ? 1 - Math.exp(-Math.min(64, now - last) / lag) : 1; last = now;
  const changed = [...scenes].filter((s) => {
    const { top, bottom, height } = s.el.getBoundingClientRect(), { shown, enter, leave } = s, far = s.shown < 0 || Math.abs(top - s.top) > view * 1.2;
    s.top = top; s.goal = unit(-top / Math.max(1, height - view)); s.enter = unit(1 - top / view); s.leave = unit(1 - bottom / view);
    // A wheel click is smoothed; a jump over whole scenes lands on its frame at once.
    s.shown = far || Math.abs(s.goal - shown) < .0004 ? s.goal : shown + (s.goal - shown) * blend;
    return s.shown !== shown || s.enter !== enter || s.leave !== leave;
  });
  for (const s of changed) s.draw(s.shown, s.enter, s.leave);
  if (changed.some((s) => s.shown !== s.goal)) raf = requestAnimationFrame(step);
}
// Under a finger the scene stays exactly where the finger is; the steps of a mouse wheel are smoothed.
const queue = () => { if (!raf) { last = performance.now() - 16; lag = matchMedia('(pointer: coarse)').matches ? 0 : 70; raf = requestAnimationFrame(step); } };

const reachOf = (el: HTMLElement) => el.querySelector<HTMLElement>(':scope > .reach') ?? el;

/**
 * Follows a tall section whose first child sticks to the screen. Calls `draw` with 0 when the section
 * reaches the top of the screen and 1 when it is about to leave, and with how far it has come into view and gone out of it.
 * The section can carry a `.reach`, for when only a part of it counts.
 * With a mouse the first value trails the scroll position a little, so that the wheel does not make the scene jump.
 */
export function watchScene(el: HTMLElement, draw: Draw) {
  const scene: Watched = { el: reachOf(el), draw, top: 0, shown: -1, goal: 0, enter: -1, leave: -1 };
  if (!scenes.size) { window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue); }
  scenes.add(scene); queue();
  return () => {
    scenes.delete(scene); if (scenes.size) return;
    cancelAnimationFrame(raf); raf = 0; window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue);
  };
}

/**
 * A link in a pinned scene can be out of sight while the keyboard reaches it. This scrolls to `rest`, the moment of the
 * scene from 0 to 1 at which its links can be read.
 */
export function showOnFocus(el: HTMLElement, rest: number) {
  const part = reachOf(el), go = (e: FocusEvent) => {
    if ((e.target as HTMLElement).matches(':focus-visible')) window.scrollTo({ top: part.getBoundingClientRect().top + scrollY + rest * (part.offsetHeight - innerHeight), behavior: 'instant' });
  };
  el.addEventListener('focusin', go);
  return () => el.removeEventListener('focusin', go);
}

/** Writes the scene values that the styles use. */
export function setScene(el: HTMLElement, p: number, enter: number, leave: number) {
  el.style.setProperty('--p', p.toFixed(4)); el.style.setProperty('--in', enter.toFixed(4)); el.style.setProperty('--out', leave.toFixed(4));
}

/** 0 before `from`, 1 after `to`, eased in between. */
export const span = (p: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (p - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Phones and tablets have little memory for graphics: there a drawing is thrown away when it is far off screen, and made again on the way back. */
export const isTouch = () => matchMedia('(pointer: coarse)').matches;
export const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
