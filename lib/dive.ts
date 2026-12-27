import films from './tunnel.json';
import { span } from './scene';

/**
 * The way of the camera: through the pupil of the main eye, along an orange passage of 60 metres and out of it, to the head
 * that waits there. The eye is drawn live (lib/eye-wall.ts, lib/eye-iris.ts), the passage is a film (lib/tunnel.ts) and the
 * head is the one of the next scene (components/opening-face.tsx); all three ask here where they are.
 *
 * The place on the way is counted in metres of the passage: 0 in the pupil, 60 at the end. In front of the eye it is below 0.
 * There the eye measures in eyeball radii; `scaleOf` turns one into the other, so that the pupil fits around the passage.
 */
export type Film = { count: number; before: number; step: number; size: number[]; widths: number[]; lens: number; head: number[][] };
/** The pupil on the screen, in pixels from the middle; `far` is the distance to it in eyeball radii. */
export type Hole = { x: number; y: number; r: number; far: number };
export const iris = { r: .5, pupil: .25 };
/** Half the height of the picture at distance 1: a vertical view of 53 degrees. */
export const lens = .5;
/** Radius of the round part of the passage that shows through the pupil, in metres: its floor lies just outside. */
const mouth = 2.28;

/** A smooth line through points that never overshoots them. It starts and ends flat. */
const curve = (x: number[], y: number[]) => {
  const s = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i])), m = y.map((_, i) => (i && i < s.length && s[i - 1] * s[i] > 0 ? 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]) : 0));
  return (at: number) => {
    let i = 0; while (i < s.length - 1 && at > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (at - x[i]) / h)), u = 1 - t;
    return y[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + y[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
};
/** The dive starts where the wall lets go of the hand. */
export const diveAt = (scrolled: number) => Math.min(1, Math.max(0, (scrolled - .03) / .97));
/** The film for a screen, and how large it is there to fill it. */
export const filmOf = (w: number, h: number) => {
  const film: Film = w / h < .62 ? films.tall : films.wide, k = Math.max(w / film.size[0], h / film.size[1]);
  return { film, wide: film.size[0] * k, high: film.size[1] * k };
};
/** Metres in the passage for one eyeball radius in front of the eye. */
export const scaleOf = (w: number, h: number) => { const { film, wide, high } = filmOf(w, h); return 2 * mouth * film.lens * Math.max(wide, high) / h * lens / iris.pupil; };
/** The place on the way at moment `p` of the dive. `start` is how far from the eye the camera is while the whole wall is in view. */
export const pathOf = (w: number, h: number, start = 6) => {
  const k = -scaleOf(w, h);
  return curve([0, .2, .3, .38, .44, .48, .62, .8, .93, 1], [...[Math.max(start, 2.7), 2.2, 1.2, .55, .2].map((far) => far * k), 0, 19, 42, 56, 60]);
};
/** The frame of the film for a place on the way. */
export const frameAt = (film: Film, place: number) => Math.min(film.count - 1, Math.max(0, Math.round(place / film.step) + film.before));

/** Where the middle of the head is in the picture of it (face/*-01.webp), as a part of its width. */
const middle = [.385, .607];
/** The head behind the end of the passage: the middle of its picture, in pixels from the middle of the screen, its width, its light, and how much of its own place it takes. */
export const headAt = (path: (p: number) => number, p: number, w: number, h: number) => {
  // It moves in the steps of the film, or it would slide about in the opening.
  const { film, wide, high } = filmOf(w, h), i = frameAt(film, path(p)), place = (i - film.before) * film.step, [x, y, size] = film.head[i], side = size * wide;
  return { x: (x - .5) * wide + (.5 - middle[0]) * side, y: (y - .5) * high + (.5 - middle[1]) * side, side, light: place < 14 ? 0 : .8 + .2 * span(place, 36, 58), own: span(place, 47, 58) };
};
