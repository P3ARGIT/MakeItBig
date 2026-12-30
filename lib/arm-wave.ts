import type { Lamp } from './arm-light';

/**
 * The arm as a row of numbers, one per lamp. Scrolling pushes the power from foot to tip, a touch lights the nearest lamps and
 * sends a pulse both ways, and an arm that is left alone breathes. The same numbers drive the light and the sound.
 */
export type ArmWave = {
  readonly values: Float32Array;
  /** How far the power reaches: below 0 is off, 1 is the tip. */
  power(to: number): void;
  /** A pointer on the picture, in fractions of it; a strike is a tap. */
  touch(x: number, y: number, reach: number): void; leave(): void; strike(lamp: number, strength?: number): void;
  nearest(x: number, y: number): number;
  /** Moves on by some seconds. True when a lamp changed and the arm must be drawn. */
  step(seconds: number): boolean;
  /** There is still something to wait for: a wave under way, or the breath. */
  readonly awake: boolean;
  /** The arm breathes by itself: slow enough for half the frames. */
  readonly calm: boolean;
};
type Pulse = { from: number; age: number; strength: number };

const speed = .55, front = .035, rest = 4, breath = 6;
/** A lamp needs .12 s to come on, and once it has faded it waits until .4 s after its last start: never more than 2.5 times a second. */
const rise = .12, again = .4;

export function createArmWave(lamps: Lamp[], shape: number, onNote?: (lamp: number, strength: number) => void): ArmWave {
  const n = lamps.length, values = new Float32Array(n), charge = new Float32Array(n), last = new Float32Array(n).fill(-9), up = new Uint8Array(n), began = new Float32Array(n).fill(-9), rising = new Uint8Array(n);
  let clock = 0, goal = -.2, at = -.2, pulses: Pulse[] = [], near = { x: 0, y: 0, reach: 0, on: false, lamp: -1 }, quiet = 0, passed = -9, sent = -9, calm = false, awake = true, struck = -1, struckAt = -9, waved = 9, busy = 0;
  const away = (i: number, x: number, y: number) => Math.hypot(lamps[i].x - x, (lamps[i].y - y) * shape);
  const nearest = (x: number, y: number) => { let best = 0; for (let i = 1; i < n; i++) if (away(i, x, y) - lamps[i].r < away(best, x, y) - lamps[best].r) best = i; return best; };
  // Notes of a passing wave are few and soft; a lamp that is touched answers at once.
  const pass = (i: number, strength: number, pause: number) => { if (clock - passed < pause) return; passed = clock; onNote?.(i, strength); };
  const pulse = (from: number, strength: number) => { pulses.push({ from, age: 0, strength }); if (pulses.length > 6) pulses.shift(); };
  const reached = (s: number, f: number) => s < f ? .07 + Math.exp(-(((s - f) / .3) ** 2)) : .95 * Math.exp(-(((s - f) / .05) ** 2));

  return {
    values, nearest, get calm() { return calm; }, get awake() { return awake; },
    power(to) { if (Math.abs(to - goal) > .001) quiet = 0; goal = to; },
    touch(x, y, reach) {
      const lamp = nearest(x, y), hit = away(lamp, x, y) < lamps[lamp].r + reach;
      if (hit && lamp !== near.lamp && clock - sent > .5) { sent = clock; pulse(lamps[lamp].s, .4); }
      if (hit || near.on) quiet = 0;
      near = { x, y, reach, on: hit, lamp: hit ? lamp : -1 };
    },
    leave() { near.on = false; near.lamp = -1; },
    strike(lamp, strength = 1) {
      quiet = 0; sent = struckAt = clock; struck = lamp; pulse(lamps[lamp].s, strength); onNote?.(lamp, strength);
      if (up[lamp] || clock - last[lamp] >= again) { if (!up[lamp]) last[lamp] = clock; up[lamp] = 1; }
    },
    step(seconds) {
      const dt = Math.min(.05, seconds), before = at; clock += dt; quiet += dt;
      // The power never jumps: a fast scroll is followed in about a second.
      const want = goal - at; at += Math.sign(want) * Math.min(Math.abs(want), Math.max(.02, Math.min(1.3, Math.abs(want) * 7)) * dt);
      for (const p of pulses) p.age += dt;
      pulses = pulses.filter((p) => p.age * speed < 1.15);
      const idle = quiet - rest, asleep = Math.min(1, Math.max(0, idle)), wave = Math.max(0, idle) % breath / breath * 1.7 - .3;
      calm = idle > 0 && !pulses.length && Math.abs(want) < .001;
      let changed = false;
      for (let i = 0; i < n; i++) {
        const { s, r } = lamps[i];
        let aim = 0, wake = 0;
        if (near.on) { const d = away(i, near.x, near.y) / (r + near.reach * .6); aim = i === near.lamp ? .8 : .6 * Math.exp(-d * d); if (aim < .06) aim = 0; }
        if (i === struck && clock - struckAt < .18) aim = 1;
        for (const p of pulses) {
          const far = Math.abs(s - p.from), d = (far - p.age * speed) / front, hit = p.strength * Math.exp(-far / .5) * Math.exp(-d * d);
          if (hit > .05) { aim = Math.max(aim, hit); wake = Math.max(wake, hit); }
        }
        // On and off again: a lamp that has begun to fade may only come back after a moment.
        if (aim > charge[i] + (up[i] ? 0 : .08) && (up[i] || clock - last[i] >= again)) {
          if (!up[i]) { up[i] = 1; last[i] = clock; if (i === near.lamp && !wake) onNote?.(i, .45); else if (wake) pass(i, .3 * wake, .085); }
          charge[i] = Math.min(aim, charge[i] + dt / rise);
        } else if (aim < charge[i]) {
          if (charge[i] - aim > .03) up[i] = 0;
          charge[i] = Math.max(aim, charge[i] * Math.exp(-dt / .5)); if (charge[i] < .003) charge[i] = 0;
        }
        const power = reached(s, at), d = (s - wave) / .16, air = asleep * .42 * Math.exp(-d * d) * Math.min(1, Math.max(0, (at - s) / .1 + 1));
        if (before < s && at >= s) pass(i, .22, .16); else if (idle > 1 && at > s && waved < s && wave >= s) pass(i, .08, .6);
        const full = power + (1 - Math.min(1, power)) * air, to = Math.min(1.2, full + charge[i] * (1.2 - Math.min(1.2, full)));
        // Whatever the cause, also a scroll that shakes: a lamp takes its time to come on, and to come back.
        let next = Math.max(to, values[i] - dt * 4);
        if (to < values[i] - .03) rising[i] = 0;
        else if (to > values[i]) {
          if (!rising[i] && clock - began[i] >= again) { rising[i] = 1; began[i] = clock; }
          next = rising[i] ? Math.min(to, values[i] + dt / rise * 1.1) : values[i];
        }
        if (Math.abs(next - values[i]) > .0004) { changed = true; busy = clock; values[i] = next; }
      }
      waved = wave;
      // Dark, with the power off, there is nothing to breathe with.
      awake = changed || pulses.length > 0 || Math.abs(goal - at) > .0005 || at > .1 || clock - busy < again;
      return changed;
    },
  };
}
