/**
 * The voice of the arm: a small, warm instrument in Web Audio, without files. Large lamps sound low, small ones high, over
 * five octaves of a five-note scale with pure intervals, so any two notes sound well together. It only ever starts from a tap.
 */
export const notes = 25;
const root = 55, scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], voicesMax = 8;
const unit = (v: number) => Math.min(1, Math.max(0, v));
export const pitch = (note: number) => root * scale[note % 5] * 2 ** Math.floor(note / 5);
/** Large lamps ring longer: 3 seconds at the foot, 1.1 at the tip. */
const lengthOf = (note: number) => 3 - 1.9 * note / (notes - 1);

export type ArmSound = {
  readonly running: boolean; start(): Promise<void>; stop(seconds?: number): void;
  /** Note 0 is the largest lamp. Strength from 0 to 1, side from -1 (left) to 1 (right). */
  play(note: number, strength: number, side: number, when?: number): void; dispose(): void;
};
type Options = { /** Runs when the sound goes on, or off by itself. */ onChange?: (running: boolean) => void; /** An offline context, to measure the sound. */ context?: BaseAudioContext };
type Voice = { note: number; from: number; ends: number; gain: GainNode; nodes: OscillatorNode[] };

/** Goes to a value from wherever it is now, also in the middle of another move. No jump, so no click. */
function glide(param: AudioParam, value: number, at: number, seconds: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(at); else { const now = param.value; param.cancelScheduledValues(at); param.setValueAtTime(now, at); }
  param.setTargetAtTime(value, at, seconds / 5);
}
/** A small hall: a moment of silence, then noise that loses its highs first. */
function hall(ctx: BaseAudioContext, seconds: number) {
  const rate = ctx.sampleRate, buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate), early = Math.floor(rate * .014);
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel); let seed = 17 + channel * 101, low = 0;
    for (let i = early; i < data.length; i++) { const t = i / data.length; seed = seed * 16807 % 2147483647; low += (.55 * (1 - t) ** 2 + .03) * (seed / 1073741823.5 - 1 - low); data[i] = low * Math.exp(-5.2 * t) * Math.min(1, (i - early) / (rate * .02)) * (1 - t); }
  }
  return buffer;
}
/** Straight up to .3, then it bends and never passes .5, which is -6 dB. */
const ceiling = () => Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, size = Math.abs(x); return Math.sign(x) * (size < .3 ? size : .3 + .2 * Math.tanh((size - .3) / .2)); });

export function createArmSound({ onChange, context }: Options = {}): ArmSound {
  let ctx = context, bus: GainNode | undefined, master: GainNode | undefined, bed: OscillatorNode[] = [], voices: Voice[] = [], running = false, gone = false, timer: ReturnType<typeof setTimeout> | undefined;
  const live = () => ctx as AudioContext;

  function build(c: BaseAudioContext) {
    bus = c.createGain(); master = c.createGain(); master.gain.value = 0;
    const send = c.createGain(), room = c.createConvolver(), cut = c.createBiquadFilter(), glue = c.createDynamicsCompressor(), top = c.createWaveShaper();
    room.buffer = hall(c, 2.2); send.gain.value = .32; cut.type = 'highpass'; cut.frequency.value = 40; top.curve = ceiling();
    for (const [param, value] of [[glue.threshold, -20], [glue.knee, 18], [glue.ratio, 3], [glue.attack, .012], [glue.release, .35]] as const) param.value = value;
    bus.connect(cut); bus.connect(send).connect(room).connect(cut); cut.connect(glue).connect(top).connect(master).connect(c.destination);
  }
  /** A fifth that is hardly there and breathes once in eleven seconds. It tells the ear that the thing is on. */
  function startBed(c: BaseAudioContext) {
    const level = c.createGain(), soft = c.createBiquadFilter(), breath = c.createOscillator(), depth = c.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 520; soft.Q.value = .4; level.gain.value = .006; breath.frequency.value = .09; depth.gain.value = .002; breath.connect(depth).connect(level.gain);
    bed = [breath, ...[[2, -3, 1], [2, 3, 1], [3, 0, .55], [4, 2, .25]].map(([ratio, detune, amount]) => { const tone = c.createOscillator(), gain = c.createGain(); tone.type = 'triangle'; tone.frequency.value = root * ratio; tone.detune.value = detune; gain.gain.value = amount; tone.connect(gain).connect(soft); return tone; })];
    soft.connect(level).connect(bus!); bed.forEach((tone) => tone.start());
  }
  const release = (voice: Voice, at: number) => { glide(voice.gain.gain, 0, at, .12); voice.nodes.forEach((tone) => tone.stop(at + .2)); };

  async function start() {
    if (gone || running) return;
    running = true; clearTimeout(timer); ctx ??= new AudioContext({ latencyHint: 'interactive' });
    if (!master) build(ctx);
    if (!context) await live().resume();
    if (!running || gone) return;
    if (!bed.length) startBed(ctx);
    glide(master!.gain, 1, ctx.currentTime, 1.2); onChange?.(true);
  }
  function stop(seconds = .9) {
    if (!running) return;
    running = false; onChange?.(false);
    if (!ctx || !master) return;
    glide(master.gain, 0, ctx.currentTime, seconds);
    if (context) return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (running) return; bed.forEach((tone) => tone.stop()); bed = []; voices = []; if (gone) void live().close(); else void live().suspend(); }, seconds * 1000 + 150);
  }
  function play(note: number, strength: number, side: number, when = 0) {
    if (!running || !ctx || !bus || (!context && live().state !== 'running') || strength <= 0) return;
    const c = ctx, at = Math.max(when, c.currentTime) + .005; strength = unit(strength);
    voices = voices.filter((voice) => voice.ends > at);
    // The same note again within a moment is a trembling finger, not a second note.
    if (voices.some((voice) => voice.note === note && at - voice.from < .12)) return;
    while (voices.length >= voicesMax) release(voices.shift()!, at);
    const f = pitch(note), length = lengthOf(note), high = note / (notes - 1), attack = .012 + .03 * (1 - strength) + .02 * (1 - high), gain = c.createGain(), soft = c.createBiquadFilter(), pan = c.createStereoPanner();
    // Low notes need more level to sound as loud as high ones.
    const peak = .085 * (.2 + .8 * strength) * (1 + .7 * (1 - high));
    soft.type = 'lowpass'; soft.Q.value = .5; soft.frequency.setValueAtTime(Math.min(9000, f * (2.5 + 5 * strength) + 350), at); soft.frequency.exponentialRampToValueAtTime(Math.max(220, f * 1.6), at + length * .55);
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(peak, at + attack); gain.gain.setTargetAtTime(0, at + attack, length / 6); gain.gain.setValueAtTime(peak * Math.exp(-6 * (length - attack) / length), at + length); gain.gain.linearRampToValueAtTime(0, at + length + .02);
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
  // A hidden tab or a locked phone goes quiet at once and stays quiet until the next tap.
  const hide = () => { if (document.visibilityState === 'hidden') stop(.18); }, away = () => stop(.18);
  if (!context) { document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', away); }
  return {
    get running() { return running; }, start, stop, play,
    dispose() {
      if (gone) return;
      gone = true; if (running) stop(.18); else if (!context && ctx) { clearTimeout(timer); void live().close(); }
      if (!context) { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', away); }
    },
  };
}
