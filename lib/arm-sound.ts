import { glide, pitch, ring, unit, type Instrument } from './instrument';

/** The voice of the arm: large lamps sound low, small ones high, over five octaves. */
export const notes = 25;
export type ArmSound = { /** Note 0 is the largest lamp. Strength from 0 to 1, side from -1 (left) to 1 (right). */ play(note: number, strength: number, side: number, when?: number): void };
type Voice = { note: number; from: number; ends: number; gain: GainNode; nodes: OscillatorNode[] };
const voicesMax = 8;
/** Large lamps ring longer: 3 seconds at the foot, 1.1 at the tip. */
const lengthOf = (note: number) => 3 - 1.9 * note / (notes - 1);

export function createArmSound(instrument: Instrument): ArmSound {
  let voices: Voice[] = [];
  const release = (voice: Voice, at: number) => { glide(voice.gain.gain, 0, at, .12); voice.nodes.forEach((tone) => tone.stop(at + .2)); };
  function play(note: number, strength: number, side: number, when = 0) {
    const stage = instrument.open(when); if (!stage || strength <= 0) return;
    const { ctx: c, at, bus } = stage; strength = unit(strength);
    voices = voices.filter((voice) => voice.ends > at);
    // The same note again within a moment is a trembling finger, not a second note.
    if (voices.some((voice) => voice.note === note && at - voice.from < .12)) return;
    while (voices.length >= voicesMax) release(voices.shift()!, at);
    const f = pitch(note), length = lengthOf(note), high = note / (notes - 1), attack = .012 + .03 * (1 - strength) + .02 * (1 - high), gain = c.createGain(), soft = c.createBiquadFilter(), pan = c.createStereoPanner();
    // Low notes need more level to sound as loud as high ones.
    const peak = .085 * (.2 + .8 * strength) * (1 + .7 * (1 - high));
    soft.type = 'lowpass'; soft.Q.value = .5; soft.frequency.setValueAtTime(Math.min(9000, f * (2.5 + 5 * strength) + 350), at); soft.frequency.exponentialRampToValueAtTime(Math.max(220, f * 1.6), at + length * .55);
    ring(gain.gain, peak, at, attack, length);
    pan.pan.value = Math.max(-.8, Math.min(.8, side));
    // A phone cannot play the lowest notes: there the octave above carries them.
    const octave = note < 8 ? .55 : .22;
    const nodes = ([['sine', 1, 0, .72, 1], ['triangle', 1, 4, .28, 1], ['sine', 2, -3, octave, .7], ['sine', note < 8 ? 4 : 3, 2, .11, .35], ['sine', 5.4, 0, .05 * strength, .09]] as const).map(([type, ratio, detune, amount, decay]) => {
      const tone = c.createOscillator(), part = c.createGain(); tone.type = type; tone.frequency.value = f * ratio; tone.detune.value = detune; part.gain.setValueAtTime(amount, at);
      if (decay < 1) part.gain.setTargetAtTime(0, at + attack, length * decay / 3);
      tone.connect(part).connect(soft); tone.start(at); tone.stop(at + length + .05); return tone;
    });
    soft.connect(gain).connect(pan).connect(bus); nodes[0].onended = () => { soft.disconnect(); pan.disconnect(); };
    voices.push({ note, from: at, ends: at + length, gain, nodes });
  }
  return { play };
}
