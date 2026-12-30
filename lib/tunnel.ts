import { filmOf, frameAt, pathOf, scaleOf, type Hole } from './dive';
import { playFrames } from './frames';

/**
 * The orange passage behind the pupil, a film of scripts/visuals/tunnel.py. As long as the eye is still around it, the film
 * is fitted to the pupil; after that it fills the screen. Both of its ends are transparent.
 */
export type Tunnel = { show(p: number): void; /** The pupil it is seen through, null once the camera is through, or undefined when there is no live eye. */ fit(hole?: Hole | null): void; dispose(): void };

export function playTunnel(canvas: HTMLCanvasElement, after: Promise<unknown>): Tunnel {
  const { film } = filmOf(canvas.parentElement!.clientWidth, canvas.parentElement!.clientHeight);
  let wide = 1, path = pathOf(1, 1), metres = 1, half = 1, hole: Hole | null | undefined, now = 0;
  const layout = film.size[0] < film.size[1] ? 'tall' : 'wide';
  const measure = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!, k = Math.max(w / film.size[0], h / film.size[1]);
    wide = film.size[0] * k; half = h / 2; path = pathOf(w, h); metres = scaleOf(w, h); canvas.style.width = wide + 'px'; canvas.style.height = film.size[1] * k + 'px';
  };
  const draw = () => {
    const place = hole ? -hole.far * metres : path(now), drawn = play.show(frameAt(film, place) / (film.count - 1)), at = (drawn - film.before) * film.step;
    // `open` is the radius of the opening in a frame from in front of it. The first frame shrinks and grows with the pupil, and so does one that stands in for a frame that is still under way.
    const open = at < 0 ? half * metres / -at / 2 : 0, fit = !open ? 1 : !hole ? Math.max(1, wide / open) : !drawn || at < place - film.step ? hole.r / open : 1, [x, y] = hole ? [hole.x, hole.y] : [0, 0];
    // Without the live eye the passage fades in from the still picture.
    canvas.style.opacity = hole !== undefined ? '1' : String(Math.min(1, Math.max(0, place / 4))); canvas.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${fit.toFixed(4)})`;
  };
  measure();
  const play = playFrames(canvas, { count: film.count, file: (i, size) => `/visuals/passage/${layout}/${size}-${String(i + 1).padStart(2, '0')}.webp`, sizes: film.widths, shape: film.size[1] / film.size[0], near: canvas.parentElement!, margin: 0, after, onFirst: () => draw() });
  const resize = () => { measure(); draw(); }; window.addEventListener('resize', resize);
  return { show(p) { now = p; draw(); }, fit(next) { hole = next; draw(); }, dispose() { play.dispose(); window.removeEventListener('resize', resize); } };
}
