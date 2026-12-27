import { playFrames } from './frames';
import { watchScene } from './scene';

/** A rendered sequence of the one thing that moves in a picture. Its first frame is the picture itself. */
export type Move = {
  folder: string; count: number; /** Small and large. */ sizes: [number, number]; shape: number;
  /** The last frame is the same as the first. */
  loop?: boolean;
  /** The picture shows the last frame, so the film runs backwards. */
  reverse?: boolean;
};
type Options = { near: Element; margin?: number; after?: Promise<unknown>; /** How many of the frames to use; they stay spread from the first to the last. */ use?: number; small?: boolean; onFirst?: () => void; onAll?: () => void };

const unit = (v: number) => Math.min(1, Math.max(0, v));
/** Answers at once and slows down towards the end. */
const slowing = (q: number) => q * (2 - q);

/** The film lies over the still picture. It comes in with the first movement and is gone again at rest, so nothing jumps. */
function openFilm(canvas: HTMLCanvasElement, { folder, count, sizes, shape, loop, reverse }: Move, { use = count, small, onFirst, ...options }: Options) {
  let at = 0, live = false;
  const paint = () => { canvas.style.opacity = String(!live ? 0 : loop ? 1 : unit(at * 2 * (use - 1))); };
  const film = playFrames(canvas, {
    ...options, count: use, loop, shape, sizes: small ? [sizes[0]] : sizes,
    file: (i, size) => `${folder}/${size}-${String(Math.round(i * (count - 1) / (use - 1)) + 1).padStart(2, '0')}.webp`,
    onFirst() { live = true; paint(); canvas.animate([{ opacity: 0 }, {}], 250); onFirst?.(); },
  });
  return { show(T: number) { at = T; film.show(reverse ? 1 - T : T); paint(); }, dispose: () => film.dispose() };
}

/** The giant of a service or sector page: it stays while the words scroll away, and moves with the scroll position. */
function hero(canvas: HTMLCanvasElement, move: Move) {
  const room = canvas.closest<HTMLElement>('.page-hero')!;
  const loaded = new Promise<void>((go) => { if (document.readyState === 'complete') go(); else window.addEventListener('load', () => go(), { once: true }); });
  let q = 0, raf = 0, timer = 0;
  // Once per visit, for whoever does not scroll: the object stirs by itself.
  const signs = ['scroll', 'pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
  const quiet = () => { clearTimeout(timer); cancelAnimationFrame(raf); signs.forEach((s) => window.removeEventListener(s, touched)); };
  let calm = scrollY < 1;
  const touched = () => { calm = false; quiet(); film.show(slowing(q)); };
  const stir = () => {
    if (!calm || document.hidden) return;
    try { if (sessionStorage.getItem('stirred')) return; sessionStorage.setItem('stirred', '1'); } catch { return; }
    const start = performance.now();
    const step = (now: number) => {
      const t = now - start, up = unit(t / 300), down = unit((t - 300) / 500);
      film.show(.1 * slowing(up) * (1 - down * down * (3 - 2 * down)));
      if (t < 800) raf = requestAnimationFrame(step); else quiet();
    };
    raf = requestAnimationFrame(step);
  };
  signs.forEach((s) => window.addEventListener(s, touched, { passive: true }));
  const film = openFilm(canvas, move, { near: room, after: loaded, onAll: () => { if (calm) timer = window.setTimeout(stir, 1400); } });
  const stop = watchScene(room, (p) => { q = p; room.style.setProperty('--p', p.toFixed(4)); film.show(slowing(p)); });
  return () => { quiet(); stop(); film.dispose(); };
}

/** The elephant on the homepage steps out in the second half of its scene, once its window is open. */
function step(canvas: HTMLCanvasElement, move: Move) {
  const scene = canvas.closest<HTMLElement>('.scene')!;
  const film = openFilm(canvas, move, { near: scene, margin: .3, use: Math.ceil(move.count / 2) });
  const stop = watchScene(scene, (p) => film.show(slowing(unit((p - .5) / .5))));
  return () => { stop(); film.dispose(); };
}

/** The rotor turns one blade per screen height and runs on a little when the page stops. */
function turn(canvas: HTMLCanvasElement, move: Move) {
  const scene = canvas.closest<HTMLElement>('.scene')!, film = openFilm(canvas, move, { near: scene });
  const goal = () => -scene.getBoundingClientRect().top / innerHeight;
  let shown = goal(), raf = 0, last = 0;
  const run = (now: number) => {
    const to = goal(), far = Math.abs(to - shown) > 2;
    shown = far ? to : shown + (to - shown) * (1 - Math.exp(-Math.min(64, now - last) / 180)); last = now;
    film.show(shown);
    raf = Math.abs(to - shown) < .002 ? 0 : requestAnimationFrame(run);
  };
  const queue = () => { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(run); } };
  film.show(shown); window.addEventListener('scroll', queue, { passive: true });
  return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', queue); film.dispose(); };
}

/** A card moves under the mouse and returns when it leaves. On a touch screen the card in the middle plays once. Nothing is fetched before that. */
function card(canvas: HTMLCanvasElement, move: Move) {
  const el = canvas.closest<HTMLElement>('.card')!, events = new AbortController();
  let film: ReturnType<typeof openFilm> | undefined, ready = false, at = 0, to = 0, raf = 0, last = 0, timer = 0;
  const run = (now: number) => {
    const past = now - last; last = now;
    at = to > at ? Math.min(to, at + past / 800) : Math.max(to, at - past / 500);
    film!.show(slowing(at));
    raf = at === to ? 0 : requestAnimationFrame(run);
    if (at === 1 && once) timer = window.setTimeout(go, 500, 0);
  };
  const go = (end: number) => {
    to = end;
    film ??= openFilm(canvas, move, { near: el, small: true, use: Math.ceil(move.count / 2), onFirst: () => { ready = true; go(to); } });
    if (ready && !raf && at !== to) { last = performance.now(); raf = requestAnimationFrame(run); }
  };
  const once = matchMedia('(hover: none)').matches;
  let middle: IntersectionObserver | undefined;
  if (once) {
    middle = new IntersectionObserver(([entry]) => { clearTimeout(timer); if (entry.isIntersecting) timer = window.setTimeout(() => { middle!.disconnect(); go(1); }, 300); }, { rootMargin: '-40% -45%' });
    middle.observe(el);
  } else {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(1); }, { signal: events.signal });
    el.addEventListener('pointerleave', () => { if (film) go(0); }, { signal: events.signal });
  }
  return () => { middle?.disconnect(); events.abort(); clearTimeout(timer); cancelAnimationFrame(raf); film?.dispose(); };
}

export const plays = { hero, step, turn, card };
