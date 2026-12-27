import { span } from './scene';

/**
 * The way of the camera through the main eye, shared by the drawing (lib/eye-wall.ts, lib/eye-hall.ts) and by the head
 * that waits behind it (components/opening-face.tsx). Distances are in eyeball radii along the line of sight, places on
 * the screen in half screen heights from the middle, with up as positive.
 */
export const iris = { z: -.9, r: .5 }, ring = { z: .8, r: .36 };
/** Half the height of the picture at distance 1: a vertical view of 53 degrees. */
export const lens = .5;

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
export const diveAt = (scrolled: number) => span(scrolled, .03, 1);
/** On a screen this narrow the camera stays back longer, so that the ring fits between the sides. */
export const isTall = (w: number, h: number) => w / h < .62;
/** The camera's place on the line of sight. `start` is where it stands while the whole wall is in view. */
export const travel = (start: number, tall: boolean) => curve([0, .22, .36, .5, .62, .75, .88, 1], [Math.min(start, -3.6), -3.1, -2.1, -1.45, ...(tall ? [-1.2, -.8, -.2] : [-1.1, -.5, .2]), 1]);
const late = [travel(-6, false), travel(-6, true)], stepAside = curve([.4, .5, .62, .75, .88, 1], [0, .024, .06, .18, .09, 0]), shift = curve([.4, .5, .62, .75, .88, 1], [0, .022, .055, .125, .11, 0]);
/** A half step to the right and down shows the sides of the ribs; the picture moves along, so the ring stays near the middle. */
export const aside = (p: number, tall: boolean) => { const part = tall ? .5 : 1, x = stepAside(p) * part, at = shift(p) * part; return { side: [x, -.83 * x], at: [at, -.84 * at] }; };

const size = curve([.5, .62, .75, .88, 1], [.2, .25, .36, .66, 1]), light = curve([.56, .75, .88, .96], [0, .5, .85, 1]), own = [curve([.75, .88, 1], [.35, .7, 1]), curve([.75, .88, 1], [0, .5, 1])], follow = curve([.75, .88, 1], [1, .6, 0]);
/** The head behind the ring: its size and light, how much of its own place it takes, and where the opening is that it stands in. */
export const headAt = (p: number, tall: boolean) => {
  const { side, at } = aside(p, tall), far = lens * Math.max(.5, ring.z - late[+tall](p)), k = follow(p);
  return { size: size(p), light: light(p), own: own[+tall](p), at: [0, 1].map((i) => (at[i] - side[i] / far) * k) };
};
