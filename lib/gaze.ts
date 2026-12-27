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
 *
 * The lids ride on that. The upper lid follows the eyeball up and down with the same jumps, the lower one a little.
 * On top lies a mood: wide open at something new, a squint at something worth a closer look, a sleepy lid that slips
 * and catches itself. A blink comes last and pulls both lids together from whatever posture they are in: shut in a
 * tenth of a second, a short touch, and back up three times slower with an uneven end. Lids draw their chances from
 * their own source, so they never change where an eye looks.
 *
 * Every eye also plays a role (`cast`): one is bored, one smiles, one can hardly stay awake. None of them is angry. The role shapes the lids at rest, and now
 * and then an eye that nobody disturbs gives a short act: it rolls, nods off, bounces or spins. An eye that is touched
 * blinks hard and answers with its own act, whoever is watching. Touched again soon it knows you, and the third time it
 * laughs, each role in its own way. Touch five eyes in a row and the whole wall plays peekaboo.
 */
export type Point = readonly [x: number, y: number, z: number];
export type Gaze = {
  /** Four numbers per eye: the direction it looks in (x, y, z) and how far its lid is closed, 0 to 1. */
  eyes: Float32Array;
  /** Two numbers per eye: the angle of the edge of the upper and of the lower lid on the shell, 0 straight ahead. */
  lids: Float32Array;
  /** Four numbers per eye that bend its lids: the slant of the upper lid, how much its middle rises, how much the middle of the lower lid rises, and the size of the pupil (1 is normal). */
  shape: Float32Array;
  /** Per eye: 1 when it has just noticed the visitor, about .5 after something else, sinking back to 0. */
  arousal: Float32Array;
  /** Per eye: seconds since it came to rest on something new; 0 during a jump. */
  settled: Float32Array;
  /** The visitor's pointer is at this point in the room. Eyes that were elsewhere notice it in a wave, near ones first. */
  look(point: Point): void;
  /** The pointer has left: attention fades sooner. */
  leave(): void;
  /** The visitor touches eye i: it blinks hard and gives its own answer. A few neighbours look up. `held`: it was let go after a long press. `hint`: it only shows that it can. Null when it is busy with something bigger. */
  poke(i: number, how?: 'tap' | 'held' | 'hint'): Act | null;
  /** A hand on the lid of eye i pushes it down: 0 is off, 1 is shut. */
  press(i: number, deep: number): void;
  /** A hand passes over eye i: half a blink. */
  stroke(i: number): void;
  /** The pointer rests on eye i, or on none (-1): its lid lifts a little. */
  hover(i: number): void;
  /** Everything that the hand has started ends now. */
  calm(): void;
  /** One frame. `hold` turns the first eye to the camera, from 0 (free) to 1 (straight into the lens). */
  step(dt: number, hold?: number): void;
};
/** What a touched eye is going to do, for the sound. Times in seconds from now. */
export type Act = {
  /** The role that it plays: its own, except after a long press. */ as: Role; /** First, second or third touch in a row. */ nth: number;
  /** Until it begins, and its length. */ wait: number; long: number; /** Two draws. */ kind: number; way: number;
  /** The neighbours that look up, and when. */ seen: { k: number; wait: number }[];
  /** This touch starts peekaboo: when every lid shuts, and when all open. */ boo?: { shut: number[]; open: number };
};
type Scene = { eyes: number[][]; wallY: number; camera: Point; figure: Point; start: Point; cast?: Role[]; seed?: number };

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
  /** How far the upper and the lower lid follow the eye up and down. */
  ride: [.74, .2],
  /** Seconds between the moods of one eye, the length of a squint, and the share of the wall that may have a mood at once. */
  mood: 14, squint: [1.1, 3], few: .14,
  /** A full squint: how far the edges stay above and below the middle of the pupil, and the highest the lower lid can go. */
  slit: [.19, .21], raise: .46,
  /** Seconds in which an eye remembers a touch, how many different eyes make the wall play, and the quiet before it plays again. */
  memory: 4, crowd: 5, rested: 30,
  /** How fast the lid goes down under a hand and up again, per second. */
  push: 50, free: 26,
  /** How fast lids move, per second: lifting, sinking, tightening, letting go, and against a flash. */
  lift: 15, sink: 3.6, tighten: 10, loosen: 5.5, guard: 30,
};
/** drop: how far the lid hangs at rest, as a part of the opening, squint: how often it narrows, doze: how often it slips off, jolt: how hard light hits it.
 *  pause: length of rests, range: size of jumps, blinks: time between blinks, social: follows others, slow: length of movements. */
const tempers = {
  calm: { pause: 1.15, range: 1, blinks: 1.1, social: .5, slow: 1.05, drop: .1, squint: .45, doze: 0, jolt: .7 },
  curious: { pause: .75, range: 1.3, blinks: 1, social: .9, slow: .95, drop: .07, squint: .8, doze: 0, jolt: .75 },
  nervous: { pause: .55, range: .65, blinks: .65, social: .7, slow: .85, drop: .05, squint: .5, doze: 0, jolt: 1 },
  sleepy: { pause: 1.6, range: .85, blinks: .8, social: .15, slow: 1.35, drop: .25, squint: .12, doze: .45, jolt: .45 },
  lazy: { pause: 1.8, range: .7, blinks: 1.3, social: .25, slow: 1.2, drop: .17, squint: .3, doze: .15, jolt: .5 },
};
/** What a role does to a face without a face. `lid` and `floor`: how far the upper lid stays above and the lower lid below the middle of the pupil. `slant` lowers the upper
 *  lid on the side of the main eye, `arch` lifts its middle, `smile` lifts the middle of the lower lid. `wide`: how far the lid is pulled open. `lens`: how often it stares at the visitor. */
type Part = { temper: Temper; lid: number; floor: number; slant: number; arch: number; smile: number; wide: number; pupil: number; away: [number, number]; lens: number; act: number; long: [number, number] };
const plain: Part = { temper: { pause: 1, range: 1, blinks: 1, social: .5, slow: 1, drop: .1, squint: .4, doze: 0, jolt: .7 }, lid: 9, floor: 9, slant: 0, arch: 0, smile: 0, wide: 0, pupil: 1, away: [0, 0], lens: .34, act: 0, long: [1.2, 1.5] };
export const roles = {
  normal: plain,
  bored: { ...plain, temper: { pause: 1.9, range: .7, blinks: 1.1, social: .08, slow: 1.4, drop: .2, squint: 0, doze: .1, jolt: .35 }, lid: .16, floor: .5, slant: -.12, arch: -.03, pupil: .85, away: [.3, .05], lens: .1, act: 9, long: [1.9, 2.5] },
  tired: { ...plain, temper: { pause: 2, range: .6, blinks: .8, social: .1, slow: 1.6, drop: .28, squint: 0, doze: .3, jolt: .4 }, lid: .17, floor: .6, slant: -.22, arch: .02, smile: 0, pupil: 1.1, away: [.05, -.09], lens: .2, act: 7, long: [3.4, 4.8] },
  curious: { ...plain, temper: { pause: .7, range: 1.4, blinks: .9, social: 1, slow: .9, drop: .02, squint: .35, doze: 0, jolt: .75 }, floor: .5, slant: -.2, arch: .12, wide: .8, pupil: 1.3, lens: .4, act: 7, long: [1.4, 2.2] },
  happy: { ...plain, temper: { pause: .9, range: .9, blinks: .6, social: .7, slow: .9, drop: .05, squint: 0, doze: 0, jolt: .5 }, lid: 9, floor: .3, arch: .06, smile: .24, wide: .6, pupil: 1.35, away: [0, .07], lens: .55, act: 6, long: [1.3, 1.9] },
  silly: { ...plain, temper: { pause: .55, range: 1.6, blinks: .7, social: .4, slow: .85, drop: .05, squint: 0, doze: 0, jolt: 1 }, lid: .56, floor: .42, slant: -.2, arch: .08, smile: .1, pupil: 1.05, lens: .2, act: 6, long: [1.8, 2.6] },
} satisfies Record<string, Part>;
export type Role = keyof typeof roles;
type Temper = { pause: number; range: number; blinks: number; social: number; slow: number; drop: number; squint: number; doze: number; jolt: number };
/** The laugh of every role at the third touch: the height of its bounces in degrees, and how far the cheek closes the eye. */
const laughs: Record<Role, [size: number, grin: number]> = { normal: [2, .6], bored: [4, .65], tired: [1.5, 1], curious: [6, .6], happy: [8, 1], silly: [5, .85] };
/** Acts at the same time, as a share of the wall, and how strong a role shows: at rest, during an act and towards the visitor. */
const stage = { few: .16, rest: .85, act: 1.3, visitor: .7 };
const order = ['calm', 'curious', 'sleepy', 'nervous', 'calm', 'lazy', 'curious'] as const;

const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
type Mood = { kind: 'squint' | 'wide' | 'doze'; from: number; until: number; deep: number; next: number };
type Spring = { x: number; v: number };
/** Moves towards a target without passing it, exact for any time step. */
const pull = (s: Spring, to: number, speed: number, dt: number) => { const d = s.x - to, k = exp(-speed * dt), m = (s.v + speed * d) * dt; s.x = to + (d + m) * k; s.v = (s.v - speed * m) * k; };
/** How far a blink has opened again: most of the way at once, a small sag, then the rest. */
const opened = (u: number) => { const w = u + .035 * sin(u * 2 * Math.PI); return 1 - (1 - w) ** 3 * (1 + 1.4 * w) - .045 * sin(Math.PI * unit((u - .42) / .58)) ** 2; };
/** Stops softly at 0. */
const above = (v: number) => .5 * (v + sqrt(v * v + .0016));
const unit = (v: number) => min(1, max(0, v)), smooth = (u: number) => u * u * (3 - 2 * u);

export function createGaze({ eyes: list, wallY, camera, figure, start, cast = [], seed = 1 }: Scene): Gaze {
  const n = list.length, eyes = new Float32Array(n * 4), arousal = new Float32Array(n), settled = new Float32Array(n), lids = new Float32Array(n * 2), shape = new Float32Array(n * 4), t = tuning;
  const chance = random(seed * 7919 + 17), between = (a: number, b: number) => a + (b - a) * chance();
  /** The turn (sideways, up) with which eye i looks at a point. */
  const aim = (i: number, [x, y, z]: Point): [number, number] => { const [ex, ez] = list[i], dx = x - ex, dy = wallY - y, dz = z - ez; return [atan2(dx, dy), atan2(dz, hypot(dx, dy))]; };
  /** Keeps an idle eye within a comfortable turn; it gets there softly, not against a wall. */
  const ease = ([a, b]: [number, number]): [number, number] => { const [side, up, down] = t.reach.map((v) => v * deg), top = b > 0 ? up : down, far = hypot(a / side, b / top), k = far > .7 ? (.7 + .3 * Math.tanh((far - .7) / .3)) / far : 1; return [a * k, b * k]; };

  const crowd = list.map(([, , r, top, low], i) => {
    const role = cast[i] ?? 'normal', part: Part = roles[role], temper: Temper = role === 'normal' ? tempers[i ? order[i % order.length] : 'calm'] : part.temper, rnd = random(seed * 104729 + i * 7451), whim = random(seed * 15485863 + i * 3571), at = aim(i, start);
    return {
      temper, rnd, r,
      slow: t.heft * sqrt(r) * temper.slow, pace: 5 + (i * 7 % 11) * .7, lens: aim(i, camera),
      // Between rest and visitor: an idle eye keeps coming back to about here.
      home: aim(i, camera).map((v, k) => v * .5 + part.away[k] * (k || i % 2 ? 1 : -1)) as [number, number],
      role, part, turn: list[0][0] >= list[i][0] ? 1 : -1, mien: { x: stage.rest, v: 0 }, grin: { x: 0, v: 0 }, lean: { x: list[0][0] >= list[i][0] ? 1 : -1, v: 0 }, shown: at, act: null as null | { from: number; until: number; way: number; kind: number; as: Role; /** Which touch it answers, 0 for none. */ nth: number }, touch: { at: -99, nth: 0, way: 1 }, hand: { x: 0, v: 0 }, deep: 0, raised: { x: 0, v: 0 }, shut: 0, next2: 1.2 + whim() * part.act,
      at, from: at, goal: at, slip: [0, 0], begin: 0, end: 0, moving: false, chase: false, fix: null as null | [number, number],
      next: .8 + 3.4 * rnd() * temper.pause, looks: 1 + Math.floor(rnd() * 3), cue: null as null | { at: number; to: [number, number]; hold: number; mood?: Mood['kind'] },
      watching: false, heard: Infinity, patience: 0,
      dart: [0, 0], shift: [0, 0], twitch: rnd() * 2, phase: rnd() * 100,
      wink: { at: 1 + rnd() * t.blink * temper.blinks, from: -9, close: .1, stay: .05, open: .25, deep: 1, twice: false, base: 0, shut: 0 },
      whim, top, low, span: top + low, ease: (.6 + .45 * sqrt(r)) * (.55 + .45 * temper.slow), mood: null as null | Mood, feel: 2 + whim() * t.mood, drop: { x: temper.drop, v: 0 }, squint: { x: 0, v: 0 },
      ride: at[1], set: 0, reset: whim() * 4, tense: 0, retense: 0, flash: { at: -9, hard: 0 },
    };
  });
  type Eye = (typeof crowd)[number];
  const playing = () => !!boo && clock < boo.end;
  /** The nearest eyes first, for every eye. */
  const near = list.map(([x, z], i) => list.map((e, k) => ({ k, far: hypot(e[0] - x, e[1] - z) })).filter((e) => e.k !== i).sort((a, b) => a.far - b.far));

  let hovered = -1, touched = -99, row: number[] = [], rested = true, boo: null | { shut: number[]; open: number; end: number } = null;
  let clock = 0, moved = -Infinity, hold = 0, pointer: Point = [...start];
  const due = { notice: between(3, 6), figure: between(6, 10), pair: between(4, 9) };

  const blink = (e: Eye, deep = 1, twice = false) => {
    const k = (.85 + .4 * sqrt(e.r)) * (.6 + .4 * e.temper.slow) * (.9 + .25 * e.whim()), w = e.wink;
    w.from = clock; w.base = max(w.shut, e.shut); w.close = .095 * k; w.stay = (deep < 1 ? .015 : .045) * k; w.open = .4 * k; w.deep = deep; w.twice = twice;
    w.at = clock + max(1.4, t.blink * e.temper.blinks * (.25 + 1.5 * e.whim() ** 1.3));
  };
  const jump = (e: Eye, i: number, to: [number, number], stay: number, chase = false) => {
    const size = hypot(to[0] - e.at[0], to[1] - e.at[1]) / deg;
    e.from = e.at; e.goal = to; e.begin = clock; e.end = clock + (.021 + .0022 * size) * e.slow; e.moving = true; e.chase = chase; e.fix = null; e.next = e.end + stay; e.slip = [0, 0];
    if (!chase && size > 14 && e.rnd() < .45) {
      // Often a big jump falls a little short and a second, tiny one repairs it.
      const k = .06 + .06 * e.rnd(); e.fix = to; e.goal = [to[0] - (to[0] - e.at[0]) * k, to[1] - (to[1] - e.at[1]) * k]; e.next = e.end + (.1 + .1 * e.rnd()) * sqrt(e.slow);
      e.looks++;
    } else if (!chase) { const k = -.02 + .07 * e.rnd(); e.slip = [(to[0] - e.at[0]) * k, (to[1] - e.at[1]) * k]; }
    if (size > 12 && clock - e.wink.from > 1.6 && e.whim() < min(.45, (size - 12) / 50) * (chase ? .5 : 1)) blink(e, e.whim() < .25 ? .6 : 1);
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
    const eager = e.part.lens, to: [number, number] = kind < eager ? ease([e.lens[0] + loose(3), e.lens[1] + loose(3)]) : kind < eager + (1 - eager) * .42 ? [e.home[0] + loose(16), e.home[1] + loose(7)] : ease([e.at[0] + loose(5), e.at[1] + loose(3)]);
    jump(e, i, to, t.stare * temper.pause * long());
  };
  const feel = (e: Eye, kind: Mood['kind'], wait: number, long: number, deep = 1) => { e.mood = { kind, from: clock + wait, until: clock + wait + long, deep, next: 0 }; e.feel = clock + wait + long + t.mood * (.4 + 1.2 * e.whim()); };
  const free = (i: number) => !crowd[i].watching && !crowd[i].cue && !crowd[i].act && (i > 0 || hold < .01);
  const tell = (i: number, wait: number, point: Point, stay: number, mood?: Mood['kind']) => { crowd[i].cue = { at: clock + wait, to: ease(aim(i, point)), hold: stay, mood }; };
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
      if (other && free(i)) { const [ox, oz, or] = list[other.k], stay = between(1.5, 2.8), doubt = crowd[i].whim() < .7; // One doubts, the other is all innocence.
        tell(i, 0, [ox, wallY - or * 1.5, oz], stay, doubt ? 'squint' : undefined); tell(other.k, between(.5, 1.1), [x, wallY - list[i][2] * 1.5, z], stay * between(.6, 1), doubt ? 'wide' : undefined); }
    }
  };

  const step = (dt: number, held = 0) => {
    clock += dt; if (boo && clock > boo.end + 4.5) boo = null; direct(); let moods = 0, acts = 0; for (const e of crowd) { if (e.mood) moods++; if (e.act) acts++; } hold += (held - hold) * (1 - exp(-dt * 9)); const quiet = clock - moved;
    for (let i = 0; i < n; i++) {
      const e = crowd[i], { rnd, temper, wink } = e;
      // Behind its closed lid an eye forgets what it was doing and turns to the visitor.
      const hidden = boo && clock > boo.shut[i] + .15 && clock < boo.end;
      if (hidden) { e.act = e.mood = e.cue = e.fix = null; e.moving = e.watching = false; e.heard = Infinity; e.at = [...e.lens]; e.slip = [0, 0]; e.next = boo!.end + (i ? .1 + e.pace * .15 : 3); e.next2 = max(e.next2, boo!.end + 2); if (clock > boo!.open) arousal[i] = .9; }
      if (!e.watching && clock >= e.heard) {
        e.heard = Infinity; e.watching = true; e.cue = null; e.patience = t.patience + min(3.2, -Math.log(1 - rnd() * .99)) * t.linger * (.6 + .4 * temper.pause); arousal[i] = 1;
        if (e.act && !e.act.nth) { e.at = [...e.shown]; e.act = null; } // From where the act has brought it.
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
        if (e.cue && clock >= e.cue.at) { const { to, hold: stay, mood } = e.cue; e.cue = null; if (mood) feel(e, mood, mood === 'wide' ? 0 : .3, stay * .85, .8 + .2 * e.whim()); arousal[i] = max(arousal[i], .5); e.looks = 1; jump(e, i, to, stay); }
        else if (clock >= e.next && !e.act && !(e.cue && e.cue.at - clock < .4)) wander(e, i);
      }
      settled[i] = e.moving ? 0 : settled[i] + dt;
      arousal[i] *= exp(-dt / 1.3);

      // Fixation is never quite still: tiny jumps on top of a slow drift.
      if (clock > e.twitch) { const size = (e.watching ? 2.6 : 1.1) * deg; e.twitch = clock + .5 + rnd() * 2.4; e.dart = [(rnd() - .5) * size, (rnd() - .5) * size * .7]; }
      const soon = 1 - exp(-dt * 45 / e.slow), a = clock + e.phase; e.shift = [e.shift[0] + (e.dart[0] - e.shift[0]) * soon, e.shift[1] + (e.dart[1] - e.shift[1]) * soon];
      let side = e.at[0] + e.shift[0] + (.22 * sin(a * .83) + .13 * sin(a * 1.97)) * deg, up = e.at[1] + e.shift[1] + (.16 * sin(a * .71 + 2) + .1 * sin(a * 2.3)) * deg;

      // The role, and its acts. An act needs an eye at rest and gives way as soon as the visitor is there.
      const { part, mien, whim: luck } = e;
      if (e.act && (clock > e.act.until || (arousal[i] > .7 && !e.act.nth))) { e.act = null; e.next = min(e.next, clock + .3 + .5 * luck()); }
      if (part.act && !e.act && clock > e.next2) {
        if (e.watching || e.moving || e.cue || e.mood || acts >= max(2, n * stage.few) || (!i && held > 0)) e.next2 = clock + .5 + luck();
        else { const long = (part.long[0] + (part.long[1] - part.long[0]) * luck()) * (.75 + .25 * sqrt(e.r)); acts++; e.act = { from: clock, until: clock + long, way: luck() < .5 ? -1 : 1, kind: luck(), as: e.role, nth: 0 }; e.next2 = clock + long + part.act * (.5 + luck()); }
      }
      let show = e.watching ? stage.visitor : stage.rest + .1 * sin(a * .31), lean = e.turn, swell = 1, nod = 0, laugh = 0, doze = 0;
      if (e.act && clock > e.act.from) {
        const { from, until, way, kind, as, nth } = e.act, long = until - from, u = unit((clock - from) / long), hush = smooth(unit(min(u, 1 - u) * 5)); show = stage.rest + (stage.act - stage.rest) * hush;
        const go = (x: number, y: number, k: number) => { side += (x - side) * k; up += (y - up) * k; };
        /** Small bounces that die down, and a cheek that pushes the eye into an arc. */
        const ha = (size: number, grin: number) => { const v = (clock - from) * 2.6; up += Math.abs(sin(v * Math.PI)) * size * deg * (1 - u) * smooth(unit(u * 12)); laugh = hush * grin * (.8 + .2 * Math.abs(cos(v * Math.PI))) * unit((.8 - u) * 5); };
        if (nth > 2) { // It gives in and laughs.
          ha(...laughs[as]);
          if (as === 'normal') go(side + way * 15 * deg, -9 * deg, hush * .8); // It tries to hide it.
          else if (as === 'bored') go(e.home[0] - way * 30 * deg, 5 * deg, smooth(unit((u - .5) * 6)) * hush); // Once, and it looks away.
          else if (as === 'tired') doze = .5 * hush;
          else if (as === 'curious') swell = 1 + .35 * hush;
          else if (as === 'happy') { doze = .7 * hush * smooth(unit((.62 - u) * 8)); swell = 1 + .4 * smooth(unit((u - .55) * 5)) * hush; } // Laughs itself shut, then beams.
          else if (as === 'silly') { const k = smooth(unit((.4 - u) * 8)); laugh *= 1 - k; swell = 1 + .5 * sin(u * 34) * hush; go(sin(u * 30) * 8 * deg, cos(u * 30) * 5 * deg, k * hush); } // Still dizzy.
        } else if (as === 'bored') { // The eye rolls over the top, the lid follows late, then it sinks with a sigh. The second time it gives up halfway.
          const w = nth > 1 ? .5 * sin(u * Math.PI) : smooth(unit(u / .62)), k = smooth(unit(u * 7)) * (1 - smooth(unit((u - .6) / .3))); go(e.home[0] * .3 - way * cos(w * Math.PI) * 34 * deg, (-4 + 21 * sin(w * Math.PI)) * deg, k); nod = -.5 * k; show += .35 * smooth(unit((u - .6) / .2)) * hush;
        } else if (as === 'tired' && nth > 1) { doze = .55 * hush; go(side * .5, -5 * deg, hush); // Halfway is far enough.
        } else if (as === 'tired') { // It nods off in steps, sinks away, starts up wide awake and is heavy again at once.
          const w = nth ? unit(u * 1.25 - .25) : u, fall = smooth(unit(w / .22)) * .45 + smooth(unit((w - .27) / .2)) * .35 + smooth(unit((w - .52) / .1)) * .2, wake = smooth(unit((w - .72) * 26)); doze = fall * (1 - wake); go(side * .4, -12 * deg * fall, doze); const up2 = wake * (1 - smooth(unit((w - .86) * 8))); show *= 1 - (nth ? max(up2, 1 - smooth(unit(w * 6))) : up2);
        } else if (as === 'curious' && nth > 1) { // From the pointer to you.
          const k = smooth(unit((u - .3) * 14)) * (1 - smooth(unit((u - .85) * 7))); go(...e.lens, k); lean *= 1 - 2 * k; swell = 1 + .35 * hush;
        } else if (as === 'curious') { // A double take: a glance aside, straight back, lids wide, head to the other side.
          const k = u < .22 ? smooth(unit(u * 14)) : 1 - smooth(unit((u - .3) * 16)); go(e.at[0] + way * 17 * deg, e.at[1] + 3 * deg, k); lean *= 1 - 2 * smooth(unit((u - .3) * 9)) * (1 - smooth(unit((u - .85) * 7))); swell = 1 + .3 * hush;
        } else if (as === 'happy') ha(nth > 1 ? 9 : 5.5, 1);
        else if (as === 'normal') { ha(1.2, .4); if (nth > 1) doze = smooth(unit(u * 5)) * (1 - smooth(unit((u - .5) * 3))); // A small smile, and then a slow wink.
        } else if (kind < .62) { // Round and round, and at the second touch once back.
          const w = u * u * (3 - 2 * u) * (nth > 1 ? 1 : kind < .3 ? 3 : 2) * 2 * Math.PI * way; go(sin(w) * 25 * deg, (3 + cos(w) * 13) * deg, hush); swell = 1 + .5 * sin(u * 21) * hush;
        } else { go(e.turn * 38 * deg, -8 * deg, hush); swell = 1 + (way > 0 ? .5 : -.45) * hush; lean = e.turn * (1 + sin(clock * 9) * .5 * hush); } // Squinting at its own nose.
      } else if (e.role === 'silly') swell = 1 + .32 * sin(a * .9) + .1 * sin(a * 3.1);
      if (boo && clock > boo.open + .45 && clock < boo.end) { const u = (clock - boo.open - .45) / (boo.end - boo.open - .45), v = (clock - boo.open) * 2.6 + e.phase * .003; up += Math.abs(sin(v * Math.PI)) * 6 * deg * (1 - u) * smooth(unit(u * 8)); laugh = .95 * smooth(unit(min(u, 1 - u) * 5)); }
      // Afterwards the main eye keeps looking and its pupil slowly opens: come in.
      if (boo && !i) swell += .7 * smooth(unit((clock - boo.end) / 1.5)) * smooth(unit((boo.end + 4.5 - clock) / 1.5));
      // Under a hand that stays, the lid shuts; a bored eye keeps a slit, a curious one peeks and a happy one purrs.
      const kept = e.deep > .9, purr = kept && e.role === 'happy', down = boo && clock > boo.shut[i] && clock < boo.open ? 1 : !kept ? e.deep : e.role === 'bored' ? .86 : e.role === 'curious' ? .8 : purr ? .45 : 1;
      pull(e.hand, down, down > e.hand.x ? t.push : t.free, dt); pull(e.raised, i === hovered ? 1 : 0, i === hovered ? 40 : 19, dt); if (purr) laugh = .92 + .08 * sin(clock * 38);
      e.shown = [side, up]; pull(e.lean, lean, 16, dt); lean = e.lean.x;
      pull(mien, show * (1 - (e.act?.nth ? 0 : .75) * unit(arousal[i] * 1.3 - .3)), show > mien.x ? 9 : 6, dt);

      // Moods. They fill the rests that the gaze takes anyway, and only a few eyes have one at the same time.
      const { whim, squint, drop } = e, pace = 1 / e.ease;
      if (e.mood && (clock > e.mood.until || (e.moving && e.mood.kind === 'squint' && !e.watching && clock > e.mood.from + .3) || (e.mood.kind === 'doze' && arousal[i] > .3))) { const was = e.mood; e.mood = null; if (was.kind === 'doze') { feel(e, 'wide', 0, .3 + .5 * whim(), .6 + .4 * whim()); if (whim() < .5) wink.at = min(wink.at, clock + .4 + .3 * whim()); } }
      if (!e.mood && !e.act && !playing() && clock > e.feel && settled[i] > .3 && arousal[i] < .75) {
        const rest = e.watching ? 9 : e.next - clock, kind = whim();
        if (moods >= max(2, n * t.few) || rest < 1) e.feel = clock + .4 + whim();
        else if (kind < temper.doze && !e.watching) { moods++; feel(e, 'doze', 0, 5 + 5 * whim()); }
        else if (whim() < temper.squint) {
          moods++; const long = min(rest, t.squint[0] + (t.squint[1] - t.squint[0]) * whim()); feel(e, 'squint', 0, long, .6 + .4 * whim());
          const other = near[i].find(({ k }) => !crowd[k].mood && !crowd[k].moving && crowd[k].temper.doze < .4); if (other && whim() < .35) feel(crowd[other.k], 'wide', .25 + .3 * whim(), long);
        } else e.feel = clock + t.mood * (.15 + .4 * whim());
      }
      const mood = e.mood && clock > e.mood.from ? e.mood : null;
      // Muscles never hold still: the lid settles anew every few seconds, and the grip of a squint changes.
      if (clock > e.reset) { e.reset = clock + 1.5 + 4 * whim(); e.set = (whim() - .5) * .07; }
      if (clock > e.retense) { e.retense = clock + .35 + .7 * whim(); e.tense = (whim() - .5) * .3; }
      // Dozing: the lid slips down in steps.
      if (mood?.kind === 'doze' && clock > mood.next) { mood.next = clock + .5 + 1.3 * whim(); mood.deep = mood.next > mood.until ? mood.deep : min(1.5, mood.deep + .06 + .14 * whim()); }

      const awake = max(min(1, arousal[i] * 1.25) * (e.act?.nth && e.role === 'tired' ? 1 - doze : 1), mood?.kind === 'wide' ? mood.deep : 0, part.wide * unit(mien.x)), hang = (temper.drop + (mood?.kind === 'doze' ? mood.deep - 1 : 0) + e.set + .014 * sin(a * .57) + .008 * sin(a * 1.7)) * (1 - awake);
      pull(drop, hang, (hang < drop.x ? t.lift : t.sink) * pace, dt);
      // Light in the eyes: narrow at once, then slowly trusting it again.
      const hit = clock - e.flash.at, guard = hit > 0 && hit < 3 ? e.flash.hard * exp(-max(0, hit - .22) / .35) : 0;
      const focus = mood?.kind === 'squint' ? mood.deep * (1 + e.tense) : e.watching && settled[i] > .8 ? .16 * temper.squint * (1 + e.tense) : 0, grip = max(focus, guard);
      pull(squint, grip, grip > squint.x ? (guard > focus ? t.guard : t.tighten * pace) : t.loosen * pace, dt);

      // The posture: riding on the eyeball, narrowed around the pupil by a squint, and never wider than the sculpture is cut.
      e.ride += (up - e.ride) * (1 - exp(-dt / (.012 * e.slow * (up > e.ride ? 1.4 : 1)))); const { top, low, span, ride } = e, tight = min(1, squint.x);
      let over = top - drop.x * span + t.ride[0] * ride + .1 * awake, under = -low + .035 + t.ride[1] * ride;
      over += (min(over - .06, max(ride, -low + .2) + t.slit[0]) - over) * tight; under += (min(-low + t.raise, max(under + .1, ride - t.slit[1])) - under) * tight;
      // The role bends that posture: a heavy lid, a frown, a cheek that pushes up.
      const much = unit(mien.x), extra = max(0, mien.x - 1); let slant = part.slant * mien.x * lean, arch = part.arch * mien.x, smile = part.smile * mien.x; const grin = e.grin; pull(grin, laugh, 11, dt);
      over += (min(over, max(ride, -low + .2) + part.lid * (1 - .55 * extra) + (part.lid > 1 ? 0 : nod * -.35)) - over) * much * (1 - tight); under += (max(under, min(-low + t.raise + .06, ride - part.floor * (1 - .35 * extra))) - under) * much * (1 - tight);
      if (grin.x > .001) { const mid = ride + .02; over += (mid + .1 - over) * grin.x; under += (mid - .1 - under) * grin.x; arch += (.2 - arch) * grin.x; smile += (.27 - smile) * grin.x; }
      over += .1 * span * e.raised.x; over = top - above(top - over); under = -low + above(under + low); over = max(over, under + .07);

      // The blink, on top of any posture. A lid lands hard and leaves slowly.
      const still = i || (hold < .01 && !held); if (clock >= wink.at && still) { const kind = whim(); blink(e, kind < .22 ? .4 + .3 * whim() : 1, kind > .92); if (mood?.kind === 'doze' || (temper.doze > .4 && whim() < .4)) { wink.close *= 1.9; wink.stay *= 3; wink.open *= 1.7; } }
      const s = clock - wink.from, u = s < wink.close ? 0 : unit((s - wink.close - wink.stay) / wink.open); let shut = 0;
      if (s < wink.close) shut = wink.base + (wink.deep - wink.base) * (1 - (1 - (s / wink.close) ** 1.8) ** 1.5); else shut = wink.deep * (1 - opened(u));
      wink.shut = shut; if (wink.twice && u > .3) blink(e);
      shut = e.shut = max(shut, doze, unit(e.hand.x)); under += .068 * shut; over += (under - over) * shut; up -= .06 * shut;
      if (!i && hold > .001) { side += (e.lens[0] - side) * hold; up += (e.lens[1] - up) * hold; over += (top - over) * hold; under -= (under + low) * hold; }
      const calm = (1 - shut) * (i ? 1 : 1 - hold); slant *= calm; arch *= calm; smile *= calm;
      shape[i * 4] = slant; shape[i * 4 + 1] = arch; shape[i * 4 + 2] = smile; shape[i * 4 + 3] = 1 + (part.pupil * swell - 1) * unit(mien.x + .1);
      lids[i * 2] = over; lids[i * 2 + 1] = under;
      eyes[i * 4] = sin(side) * cos(up); eyes[i * 4 + 1] = -cos(side) * cos(up); eyes[i * 4 + 2] = sin(up); eyes[i * 4 + 3] = unit(1 - (over - under) / span);
    }
  };
  step(0);
  return {
    eyes, lids, shape, arousal, settled, step,
    poke(i, how = 'tap') {
      if ((!i && hold > .01) || playing()) return null;
      const e = crowd[i], { role, touch } = e, held = how === 'held', tap = how === 'tap', wait = held ? .05 : .3 * sqrt(e.r); let nth = 1;
      if (tap) {
        nth = touch.nth = clock - touch.at < t.memory ? min(3, touch.nth + 1) : 1; touch.at = clock;
        if (clock - touched > t.rested) rested = true;
        if (clock - touched > t.memory) row = [];
        touched = clock; if (!row.includes(i)) row.push(i);
      }
      // After a long press it opens wide and looks twice. A tired eye stays half asleep, and a silly one was wound up.
      const as = !held || role === 'silly' ? role : role === 'tired' ? 'tired' : 'curious', way = nth === 2 ? -touch.way : e.whim() < .5 ? -1 : 1, kind = held || nth > 1 ? .1 : e.whim(); if (held && as === 'tired') nth = 2;
      let long = roles[as].long[1] * [1, .7, .85][nth - 1] * (.75 + .25 * sqrt(e.r)); if (as === 'tired') long = min(long, 2.5 - wait); touch.way = way;
      // An act that is cut short goes on from where it has brought the eye.
      if (e.act) { e.watching = true; e.patience = t.patience; jump(e, i, aim(i, pointer), 0, true); e.from = e.at = [...e.shown]; }
      e.cue = e.mood = null; e.deep = 0; arousal[i] = 1; if (!held) { e.flash = { at: clock, hard: .5 * e.temper.jolt }; blink(e); e.wink.close *= .7; }
      e.act = { from: clock + wait, until: clock + wait + long, way, kind, as, nth }; e.next2 = e.act.until + e.part.act;
      // The neighbours are only curious: one after the other they look at the eye that was touched.
      const [x, z, r] = list[i], seen: Act['seen'] = []; let left = 4;
      for (const { k, far } of near[i]) { if (!left || far > 6) break; left--; if (k && !crowd[k].act) { const wait = .25 + .1 * far; seen.push({ k, wait }); if (free(k)) tell(k, wait, [x, wallY - r * 1.5, z], 1.6); feel(crowd[k], 'wide', wait, 1.1, .7); } }
      const act: Act = { as, nth, wait, long, kind, way, seen };
      if (tap && rested && row.length === t.crowd) {
        // Peekaboo: the lids shut in a wave from here, half a second of nothing but white, and then all of them at once.
        const shut = list.map(([ex, ez]) => .55 + .025 * hypot(ex - x, ez - z)), open = max(...shut) + .65;
        act.boo = { shut, open }; boo = { shut: shut.map((s) => clock + s), open: clock + open, end: clock + open + 1.6 }; rested = false; row = [];
      }
      return act;
    },
    press(i, deep) { crowd[i].deep = deep; },
    stroke(i) { const e = crowd[i]; if (!playing()) { arousal[i] = max(arousal[i], .6); blink(e, .55); } },
    hover(i) { hovered = i; },
    calm() { hovered = -1; boo = null; crowd.forEach((e) => { e.deep = 0; }); },
    look(point) {
      const far = hypot(point[0] - pointer[0], point[2] - pointer[2]); if (far < .01) return;
      pointer = [...point]; moved = clock;
      // A finger that taps somewhere else is there at once. An eye that was on its way starts again from where it is.
      if (far > 1) crowd.forEach((e, i) => { if (e.moving && e.chase) jump(e, i, aim(i, pointer), 0, true); });
      // Where that is on the wall, as the visitor sees it.
      const k = (wallY - camera[1]) / (point[1] - camera[1]), x = camera[0] + (point[0] - camera[0]) * k, z = camera[2] + (point[2] - camera[2]) * k;
      crowd.forEach((e, i) => { if (!e.watching && e.heard === Infinity) e.heard = clock + t.react + t.wave * hypot(list[i][0] - x, list[i][1] - z) + e.rnd() * .22 * e.temper.slow; });
    },
    leave() { moved = min(moved, clock - t.patience + .4); },
  };
}
