/**
 * What the arm and the eyes share, in Web Audio and without files: a five-note scale with pure intervals, so any two notes sound well
 * together, a small hall, a ceiling, a bed, and the manners. It makes nothing before the first start, which has to come from a tap.
 */
const root = 55, scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const unit = (v: number) => Math.min(1, Math.max(0, v));
export const pitch = (note: number) => root * scale[note % 5] * 2 ** Math.floor(note / 5);

export type Stage = { ctx: BaseAudioContext; /** Never before now. */ at: number; /** Into the hall. */ bus: GainNode; /** Past the hall, for things that you touch. */ dry: GainNode };
export type Instrument = {
  /** Fades in. Also wakes a sound that the browser has put to sleep. */ start(seconds?: number): Promise<void>; stop(seconds?: number): void;
  /** Where and when a sound may be made, or null while the instrument is silent. */
  open(when?: number): Stage | null;
};

/** Goes to a value from wherever it is now, also in the middle of another move. No jump, so no click. */
export function glide(param: AudioParam, value: number, at: number, seconds: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(at); else { const now = param.value; param.cancelScheduledValues(at); param.setValueAtTime(now, at); }
  param.setTargetAtTime(value, at, seconds / 5);
}
/** Struck and left alone: up in `attack`, then away, and really at zero in the end. */
export function ring(param: AudioParam, peak: number, at: number, attack: number, length: number) {
  param.setValueAtTime(0, at); param.linearRampToValueAtTime(peak, at + attack); param.setTargetAtTime(0, at + attack, length / 6);
  param.setValueAtTime(peak * Math.exp(-6 * (length - attack) / length), at + length); param.linearRampToValueAtTime(0, at + length + .02);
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

/** With an offline context the sound can be measured. */
export function createInstrument(context?: BaseAudioContext): Instrument {
  let ctx = context, bus: GainNode | undefined, dry: GainNode | undefined, master: GainNode | undefined, bed: OscillatorNode[] = [], running = false, timer: ReturnType<typeof setTimeout> | undefined;
  const live = () => ctx as AudioContext;

  function build(c: BaseAudioContext) {
    bus = c.createGain(); dry = c.createGain(); master = c.createGain(); master.gain.value = 0;
    const send = c.createGain(), room = c.createConvolver(), cut = c.createBiquadFilter(), glue = c.createDynamicsCompressor(), top = c.createWaveShaper();
    room.buffer = hall(c, 2.2); send.gain.value = .32; cut.type = 'highpass'; cut.frequency.value = 40; top.curve = ceiling();
    for (const [param, value] of [[glue.threshold, -20], [glue.knee, 18], [glue.ratio, 3], [glue.attack, .012], [glue.release, .35]] as const) param.value = value;
    bus.connect(cut); bus.connect(send).connect(room).connect(cut); dry.connect(cut); cut.connect(glue).connect(top).connect(master).connect(c.destination);
  }
  /** A fifth that is hardly there and breathes once in eleven seconds. It tells the ear that the thing is on. */
  function startBed(c: BaseAudioContext) {
    const level = c.createGain(), soft = c.createBiquadFilter(), breath = c.createOscillator(), depth = c.createGain();
    soft.type = 'lowpass'; soft.frequency.value = 520; soft.Q.value = .4; level.gain.value = .006; breath.frequency.value = .09; depth.gain.value = .002; breath.connect(depth).connect(level.gain);
    bed = [breath, ...[[2, -3, 1], [2, 3, 1], [3, 0, .55], [4, 2, .25]].map(([ratio, detune, amount]) => { const tone = c.createOscillator(), gain = c.createGain(); tone.type = 'triangle'; tone.frequency.value = root * ratio; tone.detune.value = detune; gain.gain.value = amount; tone.connect(gain).connect(soft); return tone; })];
    soft.connect(level).connect(bus!); bed.forEach((tone) => tone.start());
  }

  // A hidden tab or a locked phone goes quiet at once and stays quiet until the next tap.
  const hide = () => { if (document.visibilityState === 'hidden') stop(.18); }, away = () => stop(.18);
  function make() {
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', away);
    return new AudioContext({ latencyHint: 'interactive' });
  }

  async function start(seconds = 1.2) {
    if (running) { if (!context && live().state !== 'running') await live().resume(); return; }
    running = true; clearTimeout(timer); ctx ??= make();
    if (!master) build(ctx);
    if (!context) await live().resume();
    if (!running) return;
    if (!bed.length) startBed(ctx);
    glide(master!.gain, 1, ctx.currentTime, seconds);
  }
  function stop(seconds = .4) {
    if (!running) return;
    running = false;
    if (!ctx || !master) return;
    glide(master.gain, 0, ctx.currentTime, seconds);
    if (context) return;
    clearTimeout(timer);
    timer = setTimeout(() => { bed.forEach((tone) => tone.stop()); bed = []; void live().suspend(); }, seconds * 1000 + 150);
  }
  return {
    start, stop,
    open(when = 0) { return running && ctx && bus && dry && (context || live().state === 'running') ? { ctx, at: Math.max(when, ctx.currentTime) + .005, bus, dry } : null; },
  };
}
