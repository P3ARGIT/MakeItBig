import type { Act } from './gaze';
import { glide, pitch, ring, unit, type Instrument, type Stage } from './instrument';

/**
 * The voice of the eyes, on the instrument of the arm. A touched eye first makes the sound of its lid, porcelain on a ball and without the hall,
 * and then says one thing in its own character, in time with its act in gaze.ts. Under a hand that strokes along, the eyes stop talking and
 * give one note each.
 */
export type EyeVoice = { /** From `tune`. */ note: number; /** Radius in metres. */ r: number; /** From -1 (left) to 1 (right). */ side: number };
export type EyesSound = {
  /** Lid and voice, in time with the act. */
  poke(eye: EyeVoice, act: Act, when?: number): void;
  /** A hand or a pointer passes by: a light lid and one note. Strength from 0 to 1. */
  stroke(eye: EyeVoice, strength?: number, when?: number): void;
  /** A neighbour looks over after `wait` seconds: a lid that you hardly hear. */
  glance(eye: EyeVoice, wait: number, when?: number): void;
  /** The wall hides and comes back laughing. One moment for every eye. */
  peekaboo(eyes: EyeVoice[], boo: NonNullable<Act['boo']>, when?: number): void;
  /** Whoever talks stops. */
  hush(): void;
};
type Talk = { eye: EyeVoice; from: number; ends: number; gain: GainNode; tones: AudioScheduledSourceNode[] };
const lowest = 5, highest = 20, talksMax = 3, strokesMax = 6;

/** A note for every eye [x, z, radius, ...]. The size chooses the place on the scale, the place on the wall one step up or down, so that a stroke along equal eyes is a melody. */
export function tune(eyes: number[][]): number[] {
  const sizes = eyes.map((e) => Math.log(e[2])), large = Math.max(...sizes), small = Math.min(...sizes), sway = [0, 1, -1];
  return eyes.map((eye, i) => {
    const place = eyes.filter((e) => e[2] === eye[2] && e[0] < eye[0]).length, middle = lowest + 1 + (highest - lowest - 2) * (large - sizes[i]) / (large - small || 1);
    return Math.round(middle) + sway[place % 3];
  });
}
/** The third touch, for every role: the steps of its laugh, how far the mouth opens, and how loud. */
const laughs: Record<Act['as'], [steps: number[], open: number, level: number]> = { normal: [[1, 2, 1], .2, .6], bored: [[1, 0], .35, .6], tired: [[2, 1, 0], .15, .55], curious: [[2, 4, 3], .65, .75], happy: [[4, 5, 3, 1], .95, .85], silly: [[4, 2, 5], .7, .75] };

export function createEyesSound(instrument: Instrument): EyesSound {
  let talks: Talk[] = [], strokes: Talk[] = [], last = -9, grain: AudioBuffer | undefined;
  const highOf = (note: number) => unit((note - lowest) / (highest - lowest));
  const release = (talk: Talk, at: number) => { glide(talk.gain.gain, 0, at, .12); talk.tones.forEach((tone) => tone.stop(at + .2)); };
  const place = (c: BaseAudioContext, side: number, to: AudioNode) => { const gain = c.createGain(), pan = c.createStereoPanner(); pan.pan.value = Math.max(-.8, Math.min(.8, side)); gain.connect(pan).connect(to); return gain; };

  /** A lid lands: three short modes of a porcelain shell, a grain of contact, and under a large lid some weight. */
  function lid({ ctx: c, dry }: Stage, { note, side }: EyeVoice, at: number, strength: number, to: AudioNode = dry) {
    const high = highOf(note), f = pitch(11 + Math.round(.8 * (note - lowest))), out = place(c, side, to), soft = c.createBiquadFilter(), level = .058 * strength * (1.15 - .4 * high);
    soft.type = 'lowpass'; soft.Q.value = .4; soft.frequency.value = 1500 + 2600 * high + 900 * strength; soft.connect(out);
    const hit = (ratio: number, amount: number, attack: number, length: number) => { const tone = c.createOscillator(), part = c.createGain(); tone.frequency.value = f * ratio; ring(part.gain, level * amount, at, attack, length); tone.connect(part).connect(soft); tone.start(at); tone.stop(at + length + .03); return tone; };
    const body = hit(1, .75, .003, .2 - .1 * high); hit(2.76, .34, .002, .1 - .045 * high); hit(5.4, .1, .0015, .045);
    if (high < .75) { const weight = hit(1, (1 - high) * 1.1, .006, .17); weight.frequency.setValueAtTime(150 + 130 * high, at); weight.frequency.exponentialRampToValueAtTime(92 + 90 * high, at + .1); }
    if (!grain) { grain = c.createBuffer(1, Math.floor(c.sampleRate * .06), c.sampleRate); const data = grain.getChannelData(0); let seed = 29; for (let i = 0; i < data.length; i++) { seed = seed * 16807 % 2147483647; data[i] = seed / 1073741823.5 - 1; } }
    const touch = c.createBufferSource(), band = c.createBiquadFilter(), part = c.createGain(); touch.buffer = grain; band.type = 'bandpass'; band.Q.value = .8; band.frequency.value = 900 + 1500 * high; ring(part.gain, level * .8, at, .0015, .022);
    touch.connect(band).connect(part).connect(soft); touch.start(at); touch.stop(at + .05);
    body.onended = () => { soft.disconnect(); out.disconnect(); };
  }
  /** One breath: the tones of the arm behind a mouth that opens and closes. `way` lists moments (seconds) and notes that the pitch passes; between them it slides. */
  function sing(c: BaseAudioContext, to: AudioNode, at: number, length: number, level: number, way: [number, number][], mouth: [number, number], held = false): AudioScheduledSourceNode[] {
    const first = way[0][1], high = highOf(first), gain = c.createGain(), vowel = c.createBiquadFilter(), soft = c.createBiquadFilter(), hz = (n: number) => pitch(Math.floor(n)) * (pitch(Math.floor(n) + 1) / pitch(Math.floor(n))) ** (n % 1);
    // The vowel lifts a small voice more than a large one, and a held tone sounds louder than a struck one.
    const peak = .047 * level * (held ? .66 : 1) * (1 + 1.15 * (1 - high));
    if (held) { gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(peak, at + length * .3); gain.gain.linearRampToValueAtTime(peak * .8, at + length * .6); gain.gain.setTargetAtTime(0, at + length * .6, length * .1); gain.gain.setValueAtTime(peak * .8 * Math.exp(-4), at + length); gain.gain.linearRampToValueAtTime(0, at + length + .03); }
    else ring(gain.gain, peak, at, .022 + .014 * (1 - high), length);
    vowel.type = 'peaking'; vowel.Q.value = 1.1; vowel.gain.value = 7; soft.type = 'lowpass'; soft.Q.value = .5;
    const [shut, open] = mouth.map((v) => 260 + 1100 * v);
    for (const [filter, times] of [[vowel, 1], [soft, 2.6]] as const) { const from = (v: number) => Math.min(7000, (v + hz(first) * .8) * times); filter.frequency.setValueAtTime(from(shut), at); filter.frequency.exponentialRampToValueAtTime(from(open), at + length * .3); filter.frequency.exponentialRampToValueAtTime(from(shut) * .8, at + length); }
    const tones = ([['sine', 1, 0, .7], ['triangle', 1, 4, .3], ['sine', 2, -3, first < 8 ? .5 : .24], ['sine', 3, 2, .1]] as const).map(([type, ratio, detune, amount]) => {
      const tone = c.createOscillator(), part = c.createGain(); tone.type = type; tone.detune.value = detune; part.gain.value = amount; tone.frequency.setValueAtTime(hz(first) * ratio, at);
      way.slice(1).forEach(([t, n]) => tone.frequency.exponentialRampToValueAtTime(hz(n) * ratio, at + t)); tone.connect(part).connect(vowel); tone.start(at); tone.stop(at + length + .05); return tone;
    });
    vowel.connect(soft).connect(gain).connect(to); tones[0].onended = () => { vowel.disconnect(); gain.disconnect(); };
    return tones;
  }
  /** What a character says, in time with its act. Fractions of a note are the scoops of a voice; every sound rests on a note of the scale. */
  function speak(stage: Stage, eye: EyeVoice, act: Act) {
    const { ctx: c, bus } = stage, { note: n, side } = eye, { long, as: role, nth } = act, from = stage.at + act.wait, gain = place(c, side, bus), tones: AudioScheduledSourceNode[] = []; let ends = from;
    const say = (t: number, length: number, level: number, way: [number, number][], mouth: [number, number], held = false) => { tones.push(...sing(c, gain, from + t, length, level, way, mouth, held)); ends = Math.max(ends, from + t + length + .03); };
    // Ha, ha, ha: a note each time the eye touches down, 2.6 times a second, softer and lower as the bounces die.
    const laugh = (steps: number[], open: number, level: number, start = 0) => steps.forEach((step, k) => say(start + k / 2.6, .33, level * (1 - .8 * k / 2.6 / long), [[0, n + step - .5], [.05, n + step], [.33, n + step - .3]], [open * .5, open]));
    if (nth > 2) laugh(...laughs[role], role === 'silly' ? .3 * long : 0);
    else if (role === 'happy') laugh(nth > 1 ? [2, 5, 3] : [3, 4, 2, 0], .8, .8);
    else if (role === 'normal') { // Yes? And then: you again.
      if (nth > 1) say(.05, .5, .6, [[0, n + 2], [.3, n + 1]], [.1, .25]); else laugh([0, 1], .25, .7);
    } else if (role === 'tired' && nth > 1) say(.1, .6 * long, .6, [[0, n + 1], [.5 * long, n - 1]], [.05, .3], true);
    else if (role === 'tired') { // A yawn that sinks with the lid, a rest, and a tiny start when the eye wakes up.
      const fall = .2 * long, wake = .776 * long, sink = Math.min(1.35, (wake - fall) * .92);
      say(fall, sink, .85, [[0, n + 1], [sink * .28, n + 3], [sink * .95, n - 1]], [.05, .75], true); say(wake, .15, .6, [[0, n + 3], [.05, n + 4]], [.3, .5]);
    } else if (role === 'curious') { // Hm. Hm? The second one comes as the eye snaps back.
      const up = nth > 1 ? 5 : 4; say(.04 * long, .22, .6, [[0, n + 1], [.2, n + .8]], [.1, .2]); say(.31 * long, .5, .66, [[0, n + 1], [.09, n + 1], [.26, n + up]], [.2, .7]);
    } else if (role === 'bored' && nth > 1) say(.05, .6 * long, .6, [[0, n], [.25 * long, n + 1], [.5 * long, n]], [.05, .25], true); // Halfway up and back.
    else if (role === 'bored') { // Over the top with the eye, then a sigh.
      say(0, .6 * long, .7, [[0, n], [.31 * long, n + 2], [.58 * long, n]], [.05, .3], true); say(.63 * long, .55, .55, [[0, n], [.5, n - 2]], [.3, .1]);
    } else if (act.kind < .62) { // Round and round: four small notes for every turn, fastest halfway, like the eye.
      const turns = nth > 1 ? 1 : act.kind < .3 ? 3 : 2, steps = nth > 1 ? [4, 2, 0, 2] : [0, 2, 4, 2];
      for (let k = 0; k <= turns * 4; k++) {
        // A touch ahead of the eye, so that the last note falls while it still turns.
        const w = k / turns / 4, u = .5 - Math.sin(Math.asin(1 - 2 * w) / 3); say(.92 * u * long, k === turns * 4 ? .5 : .24, .5 + .2 * Math.sin(w * Math.PI), [[0, n + steps[k % 4]]], [.2, .5]); }
    } else { // Cross-eyed: a hum that wobbles, and a small way out.
      const hum: [number, number][] = [[0, n + 1]]; for (let k = 1; k * .35 < .75 * long; k++) hum.push([k * .35, n + (k % 2 ? 1.25 : .9)]);
      say(0, .75 * long, .7, hum, [.1, .3], true); say(.82 * long, .3, .7, [[0, n + 2], [.06, n + 3]], [.3, .7]);
    }
    talks.push({ eye, from: stage.at, ends, gain, tones });
  }
  /** One note of the eye, short and round. */
  function hum({ ctx: c, bus }: Stage, eye: EyeVoice, at: number, strength: number) {
    strokes = strokes.filter((s) => s.ends > at); while (strokes.length >= strokesMax) release(strokes.shift()!, at);
    const length = .95 - .3 * highOf(eye.note), gain = place(c, eye.side, bus);
    strokes.push({ eye, from: at, ends: at + length, gain, tones: sing(c, gain, at, length, .8 * strength, [[0, eye.note]], [.2, .6]) });
  }
  return {
    poke(eye, act, when = 0) {
      const stage = instrument.open(when); if (!stage) return;
      const { at } = stage, busy = at - last < .22; last = at; talks = talks.filter((talk) => talk.ends > at);
      // The lid needs a moment to come down, a large one more. Then it lets go again, lighter.
      const land = .066 * (.85 + .4 * Math.sqrt(eye.r)); lid(stage, eye, at + land, 1); lid(stage, eye, at + land * 2.1, .22);
      for (const talk of talks.filter((t) => t.eye === eye)) { release(talk, at); talks.splice(talks.indexOf(talk), 1); }
      if (busy || act.boo) { hum(stage, eye, at + land, .7); return; }
      while (talks.length >= talksMax) release(talks.shift()!, at);
      speak(stage, eye, act);
    },
    stroke(eye, strength = .4, when = 0) {
      const stage = instrument.open(when); if (!stage || strength <= 0) return;
      const { at } = stage; strength = unit(strength);
      if (strokes.some((s) => s.eye.note === eye.note && Math.abs(at - s.from) < .25)) return; // A trembling hand, or two equal eyes at once.
      lid(stage, eye, at, .4 * strength); hum(stage, eye, at, strength);
    },
    glance(eye, wait, when = 0) { const stage = instrument.open(when); if (stage) lid(stage, eye, stage.at + wait, .13); },
    peekaboo(eyes, { shut, open }, when = 0) {
      const stage = instrument.open(when); if (!stage) return;
      const { ctx: c, at } = stage, gain = place(c, 0, stage.bus), tones: AudioScheduledSourceNode[] = [], seen = eyes.map((eye, i) => ({ eye, i })).filter(({ eye }) => Math.abs(eye.side) < 1);
      for (const { eye, i } of seen) lid(stage, eye, at + shut[i] + .06, .3, gain);
      // Six of them, spread over the wall, do the laughing for all, just after the lids fly open.
      const step = Math.max(1, Math.floor(seen.length / 6));
      seen.filter((_, k) => k % step === 0).slice(0, 6).forEach(({ eye }, k) => {
        const out = place(c, eye.side, gain); lid(stage, eye, at + open + .02 * k, .25, gain);
        [3, 4, 2, 0].forEach((up, j) => tones.push(...sing(c, out, at + open + .5 + .03 * k + j / 2.6, .33, .5 * (1 - .18 * j), [[0, eye.note + up - .5], [.05, eye.note + up], [.33, eye.note + up - .3]], [.4, .8])));
      });
      for (const talk of talks) release(talk, at + shut.reduce((a, b) => Math.min(a, b)));
      talks = [{ eye: eyes[0], from: at, ends: at + open + 2.2, gain, tones }];
    },
    hush() { const stage = instrument.open(); if (stage) [...talks, ...strokes].forEach((talk) => release(talk, stage.at)); talks = []; strokes = []; },
  };
}
