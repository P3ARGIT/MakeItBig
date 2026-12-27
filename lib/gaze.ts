/**
 * Decides where every eye of the wall looks and how far its lid is closed. Pure and seeded: the same seed and the
 * same steps give the same movement.
 *
 * Eyes do not glide, they rest on something and then jump. The numbers come from human eyes: a jump of A degrees
 * takes 21 + 2.2 A ms, most jumps are small (about exponential), sideways is easier than up and down, a big jump
 * often comes with a blink, and a lid closes about twice as fast as it opens. These eyes are up to three metres
 * wide, so time stretches with the square root of the size, like the swing of a longer pendulum.
 *
 * Every eye has a temperament. Together they are one crowd: some follow a neighbour that has seen something, now and
 * then a few look down at the small figure, and sometimes two of them look at each other.
 */
export type Point = readonly [x: number, y: number, z: number];
export type Gaze = {
  /** Four numbers per eye: the direction it looks in (x, y, z) and how far its lid is closed, 0 to 1. */
  eyes: Float32Array;
  /** Per eye: 1 when it has just noticed the visitor, about .5 after something else, sinking back to 0. */
  arousal: Float32Array;
  /** Per eye: seconds since it came to rest on something new; 0 during a jump. */
  settled: Float32Array;
  /** The visitor's pointer is at this point in the room. Eyes that were elsewhere notice it in a wave, near ones first. */
  look(point: Point): void;
  /** The pointer has left: attention fades sooner. */
  leave(): void;
  /** One frame. `hold` turns the first eye to the camera, from 0 (free) to 1 (straight into the lens). */
  step(dt: number, hold?: number): void;
};
type Scene = { eyes: number[][]; wallY: number; camera: Point; figure: Point; start: Point; seed?: number };

const deg = Math.PI / 180, { min, max, exp, hypot, sqrt, sin, cos, atan2 } = Math;
export const tuning = {
  /** How much longer than in a human eye a jump takes in an eye with a radius of one metre. */
  heft: 3.7,
  /** Typical jump in degrees, before temperament, and the furthest an idle eye turns: sideways, up, down. */
  jump: 11, reach: [42, 13, 17],
  /** Seconds an eye rests: during a quick look around, and between two of those. */
  glance: .75, stare: 3.1,
  /** Seconds between blinks. */
  blink: 13,
  /** Seconds without movement before the first eye loses interest, and the typical extra time of the others. */
  patience: 2.5, linger: 2,
  /** The wave when the visitor is noticed: first reaction in seconds, and seconds per metre of wall. */
  react: .12, wave: .045,
  /** Seconds between moments of the crowd: a shared discovery, a look at the figure, two eyes that meet. */
  notice: 6, figure: 13, pair: 11,
};
/** pause: length of rests, range: size of jumps, blinks: time between blinks, social: follows others, droop: heavy lid, slow: length of movements. */
const tempers = {
  calm: { pause: 1.15, range: 1, blinks: 1.1, social: .5, droop: 0, slow: 1.05 },
  curious: { pause: .75, range: 1.3, blinks: 1, social: .9, droop: 0, slow: .95 },
  nervous: { pause: .55, range: .65, blinks: .65, social: .7, droop: 0, slow: .85 },
  sleepy: { pause: 1.6, range: .85, blinks: .8, social: .15, droop: .15, slow: 1.35 },
  lazy: { pause: 1.8, range: .7, blinks: 1.3, social: .25, droop: .06, slow: 1.2 },
};
const order = ['calm', 'curious', 'sleepy', 'nervous', 'calm', 'lazy', 'curious'] as const;

const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const unit = (v: number) => min(1, max(0, v)), smooth = (u: number) => u * u * (3 - 2 * u);

export function createGaze({ eyes: list, wallY, camera, figure, start, seed = 1 }: Scene): Gaze {
  const n = list.length, eyes = new Float32Array(n * 4), arousal = new Float32Array(n), settled = new Float32Array(n), t = tuning;
  const chance = random(seed * 7919 + 17), between = (a: number, b: number) => a + (b - a) * chance();
  /** The turn (sideways, up) with which eye i looks at a point. */
  const aim = (i: number, [x, y, z]: Point): [number, number] => { const [ex, ez] = list[i], dx = x - ex, dy = wallY - y, dz = z - ez; return [atan2(dx, dy), atan2(dz, hypot(dx, dy))]; };
  /** Keeps an idle eye within a comfortable turn; it gets there softly, not against a wall. */
  const ease = ([a, b]: [number, number]): [number, number] => { const [side, up, down] = t.reach.map((v) => v * deg), top = b > 0 ? up : down, far = hypot(a / side, b / top), k = far > .7 ? (.7 + .3 * Math.tanh((far - .7) / .3)) / far : 1; return [a * k, b * k]; };

  const crowd = list.map(([, , r], i) => {
    const temper = tempers[i ? order[i % order.length] : 'calm'], rnd = random(seed * 104729 + i * 7451), at = aim(i, start);
    return {
      temper, rnd, r,
      slow: t.heft * sqrt(r) * temper.slow, pace: 5 + (i * 7 % 11) * .7, lens: aim(i, camera),
      // Between rest and visitor: an idle eye keeps coming back to about here.
      home: aim(i, camera).map((v) => v * .5) as [number, number],
      at, from: at, goal: at, slip: [0, 0], begin: 0, end: 0, moving: false, chase: false, fix: null as null | [number, number],
      next: .8 + 3.4 * rnd() * temper.pause, looks: 1 + Math.floor(rnd() * 3), cue: null as null | { at: number; to: [number, number]; hold: number },
      watching: false, heard: Infinity, patience: 0,
      dart: [0, 0], shift: [0, 0], twitch: rnd() * 2, phase: rnd() * 100,
      wink: { at: 1 + rnd() * t.blink * temper.blinks, from: -9, close: .1, stay: .05, open: .25, deep: 1, twice: false }, lid: .03,
    };
  });
  type Eye = (typeof crowd)[number];
  /** The nearest eyes first, for every eye. */
  const near = list.map(([x, z], i) => list.map((e, k) => ({ k, far: hypot(e[0] - x, e[1] - z) })).filter((e) => e.k !== i).sort((a, b) => a.far - b.far));

  let clock = 0, moved = -Infinity, hold = 0, pointer: Point = [...start];
  const due = { notice: between(3, 6), figure: between(6, 10), pair: between(4, 9) };

  const blink = (e: Eye, deep = 1, twice = false) => {
    const k = (.85 + .4 * sqrt(e.r)) * (.6 + .4 * e.temper.slow) * (.9 + .25 * e.rnd()), w = e.wink;
    w.from = clock; w.close = .095 * k; w.stay = (deep < 1 ? .015 : .045) * k; w.open = .25 * k; w.deep = deep; w.twice = twice;
    w.at = clock + max(1.4, t.blink * e.temper.blinks * (.25 + 1.5 * e.rnd() ** 1.3));
  };
  const jump = (e: Eye, i: number, to: [number, number], stay: number, chase = false) => {
    const size = hypot(to[0] - e.at[0], to[1] - e.at[1]) / deg;
    e.from = e.at; e.goal = to; e.begin = clock; e.end = clock + (.021 + .0022 * size) * e.slow; e.moving = true; e.chase = chase; e.fix = null; e.next = e.end + stay; e.slip = [0, 0];
    if (!chase && size > 14 && e.rnd() < .45) {
      // Often a big jump falls a little short and a second, tiny one repairs it.
      const k = .06 + .06 * e.rnd(); e.fix = to; e.goal = [to[0] - (to[0] - e.at[0]) * k, to[1] - (to[1] - e.at[1]) * k]; e.next = e.end + (.1 + .1 * e.rnd()) * sqrt(e.slow);
      e.looks++;
    } else if (!chase) { const k = -.02 + .07 * e.rnd(); e.slip = [(to[0] - e.at[0]) * k, (to[1] - e.at[1]) * k]; }
    if (size > 12 && clock - e.wink.from > 1.6 && e.rnd() < min(.45, (size - 12) / 50) * (chase ? .5 : 1)) blink(e, e.rnd() < .25 ? .6 : 1);
  };
  /** An idle eye picks its next rest: small steps while it looks around, then a longer stare. */
  const wander = (e: Eye, i: number) => {
    const { rnd, temper } = e, long = () => exp((rnd() + rnd() + rnd() - 1.5) * 1.1);
    if (e.fix) { const to = e.fix; jump(e, i, to, t.glance * temper.pause * long()); return; }
    if (e.looks-- > 0) {
      const size = min(38, 1.5 + -Math.log(1 - rnd() * .98) * t.jump * temper.range) * deg;
      const step = (): [number, number] => { const a = rnd() * 2 * Math.PI, y = sin(a) * .5; const k = size / hypot(cos(a), y); return [e.at[0] + cos(a) * k, e.at[1] + y * k]; };
      const off = (p: [number, number]) => hypot(p[0] - e.home[0], (p[1] - e.home[1]) * 1.8), one = step(), two = step();
      jump(e, i, ease((off(one) < off(two)) === rnd() < .8 ? one : two), t.glance * temper.pause * long()); return;
    }
    e.looks = 1 + Math.floor(rnd() * 3.4); const kind = rnd(), loose = (v: number) => (rnd() - .5) * v * deg;
    // The stare: at the visitor, near home, or simply where the last look ended.
    const to: [number, number] = kind < .34 ? ease([e.lens[0] + loose(3), e.lens[1] + loose(3)]) : kind < .62 ? [e.home[0] + loose(16), e.home[1] + loose(7)] : ease([e.at[0] + loose(5), e.at[1] + loose(3)]);
    jump(e, i, to, t.stare * temper.pause * long());
  };
  const free = (i: number) => !crowd[i].watching && !crowd[i].cue && (i > 0 || hold < .01);
  const tell = (i: number, wait: number, point: Point, stay: number) => { crowd[i].cue = { at: clock + wait, to: ease(aim(i, point)), hold: stay }; };
  /** Moments that several eyes share. Each one reacts in its own time. */
  const direct = () => {
    if (clock > due.notice) {
      due.notice = clock + t.notice * between(.6, 1.5); const i = Math.floor(chance() * n), [x, z] = list[i];
      const side = (chance() < .5 ? -1 : 1) * (Math.abs(x) > 8 ? -Math.sign(x) * (chance() < .75 ? 1 : -1) : 1), point: Point = [x + side * between(2.5, 7), between(-6, -3), max(.4, z + between(-1.8, 1.6))];
      if (free(i)) { tell(i, 0, point, between(1.4, 2.8)); let left = 4; for (const { k, far } of near[i]) { if (far > 5.5 || !left) break; if (free(k) && chance() < crowd[k].temper.social * (1.15 - far / 7)) { left--; tell(k, .25 + .08 * far + chance() * .7, point, between(.8, 2.4)); } } }
    }
    if (clock > due.figure) {
      due.figure = clock + t.figure * between(.7, 1.4); let left = 3 + Math.floor(chance() * 4), wait = 0;
      const close = list.map(([x], k) => ({ k, far: Math.abs(x - figure[0]) })).sort((a, b) => a.far - b.far).slice(0, max(8, n / 2.6));
      for (const { k } of close) if (left && free(k) && chance() < .3 + .3 * crowd[k].temper.social) { left--; tell(k, wait, figure, between(1.1, 2.8)); wait += between(.1, .55); }
    }
    if (clock > due.pair) {
      due.pair = clock + t.pair * between(.6, 1.5); const i = Math.floor(chance() * n), [x, z] = list[i];
      const other = near[i].find(({ k, far }) => far < 5 && free(k) && Math.abs(list[k][1] - z) < Math.abs(list[k][0] - x));
      if (other && free(i)) { const [ox, oz, or] = list[other.k], stay = between(1.5, 2.8); tell(i, 0, [ox, wallY - or * 1.5, oz], stay); tell(other.k, between(.5, 1.1), [x, wallY - list[i][2] * 1.5, z], stay * between(.6, 1)); }
    }
  };

  const step = (dt: number, held = 0) => {
    clock += dt; direct(); hold += (held - hold) * (1 - exp(-dt * 9)); const quiet = clock - moved;
    for (let i = 0; i < n; i++) {
      const e = crowd[i], { rnd, temper, wink } = e;
      if (!e.watching && clock >= e.heard) {
        e.heard = Infinity; e.watching = true; e.cue = null; e.patience = t.patience + min(3.2, -Math.log(1 - rnd() * .99)) * t.linger * (.6 + .4 * temper.pause); arousal[i] = 1;
        jump(e, i, aim(i, pointer), 0, true);
      } else if (e.watching && quiet > e.patience) { e.watching = false; e.looks = rnd() < .5 ? 0 : 1; e.next = clock; }

      // The direction: a jump, following the pointer, or resting.
      if (e.moving) {
        const u = unit((clock - e.begin) / (e.end - e.begin)), size = e.end - e.begin, lean = min(.45, .12 + size * .5), w = smooth(u + lean * u * (1 - u));
        const to = e.chase ? aim(i, pointer) : [e.goal[0] + e.slip[0], e.goal[1] + e.slip[1]];
        e.at = [e.from[0] + (to[0] - e.from[0]) * w, e.from[1] + (to[1] - e.from[1]) * w];
        if (u >= 1) e.moving = false;
      } else if (e.watching) {
        const to = aim(i, pointer), k = 1 - exp(-dt * e.pace); e.at = [e.at[0] + (to[0] - e.at[0]) * k, e.at[1] + (to[1] - e.at[1]) * k];
      } else {
        const k = exp(-dt / (.035 * e.slow)), s = e.slip; e.at = [e.at[0] - s[0] * (1 - k), e.at[1] - s[1] * (1 - k)]; e.slip = [s[0] * k, s[1] * k];
        if (e.cue && clock >= e.cue.at) { const { to, hold: stay } = e.cue; e.cue = null; arousal[i] = max(arousal[i], .5); e.looks = 1; jump(e, i, to, stay); }
        else if (clock >= e.next && !(e.cue && e.cue.at - clock < .4)) wander(e, i);
      }
      settled[i] = e.moving ? 0 : settled[i] + dt;
      arousal[i] *= exp(-dt / 1.3);

      // Fixation is never quite still: tiny jumps on top of a slow drift.
      if (clock > e.twitch) { const size = (e.watching ? 2.6 : 1.1) * deg; e.twitch = clock + .5 + rnd() * 2.4; e.dart = [(rnd() - .5) * size, (rnd() - .5) * size * .7]; }
      const soon = 1 - exp(-dt * 45 / e.slow), a = clock + e.phase; e.shift = [e.shift[0] + (e.dart[0] - e.shift[0]) * soon, e.shift[1] + (e.dart[1] - e.shift[1]) * soon];
      let side = e.at[0] + e.shift[0] + (.22 * sin(a * .83) + .13 * sin(a * 1.97)) * deg, up = e.at[1] + e.shift[1] + (.16 * sin(a * .71 + 2) + .1 * sin(a * 2.3)) * deg;

      // The lid: it sinks a little when the eye looks down, lifts when something happens, and blinks.
      const still = i || (hold < .01 && !held); if (clock >= wink.at && still) { const kind = rnd(); blink(e, kind < .2 ? .4 + .3 * rnd() : 1, kind > .94); }
      const s = clock - wink.from; let shut = 0;
      if (s < wink.close) shut = smooth(s / wink.close); else if (s < wink.close + wink.stay) shut = 1; else { const u = (s - wink.close - wink.stay) / wink.open; if (u < 1) shut = 1 - smooth(u ** .75); else if (wink.twice) blink(e); }
      shut *= wink.deep;
      const rest = min(.2, max(0, .03 - .3 * up)) + temper.droop * (1 + .25 * sin(a * .31)) * (1 - .8 * arousal[i]); e.lid += (rest - e.lid) * (1 - exp(-dt * 11));
      let lid = max(e.lid, shut + e.lid * .4 * (1 - shut)); up -= .035 * shut;
      if (!i && hold > .001) { side += (e.lens[0] - side) * hold; up += (e.lens[1] - up) * hold; lid *= 1 - hold; }
      // Never quite 0: the shadow under the lid would switch off.
      eyes[i * 4] = sin(side) * cos(up); eyes[i * 4 + 1] = -cos(side) * cos(up); eyes[i * 4 + 2] = sin(up); eyes[i * 4 + 3] = min(1, max(.004, lid));
    }
  };
  step(0);
  return {
    eyes, arousal, settled, step,
    look(point) {
      if (hypot(point[0] - pointer[0], point[2] - pointer[2]) < .01) return;
      pointer = [...point]; moved = clock;
      // Where that is on the wall, as the visitor sees it.
      const k = (wallY - camera[1]) / (point[1] - camera[1]), x = camera[0] + (point[0] - camera[0]) * k, z = camera[2] + (point[2] - camera[2]) * k;
      crowd.forEach((e, i) => { if (!e.watching && e.heard === Infinity) e.heard = clock + t.react + t.wave * hypot(list[i][0] - x, list[i][1] - z) + e.rnd() * .22 * e.temper.slow; });
    },
    leave() { moved = min(moved, clock - t.patience + .4); },
  };
}
