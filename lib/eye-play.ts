import type { EyeVoice, EyesSound } from './eyes-sound';
import eyes from './eyes.json';
import { createEyeWall, type EyeWall, type Layout, type Spot } from './eye-wall';
import type { Act } from './gaze';
import { enter, instrument, isOn, listen, wake } from './sound';

/**
 * The hand on the eyelid: ties pointer, finger and keys to the eyes and their voice. A press pushes the lid down, letting go makes the
 * eye answer, a long press keeps it shut, and a hand that strokes along gets half a blink from every eye that it reaches. Moving up
 * or down always scrolls, and once the page scrolls, the wall is left alone.
 */
export type EyePlay = {
  dive(scrolled: number, zoom: number): void; follow: EyeWall['follow']; /** For a tap from before the wall was there. */ tap(e: PointerEvent): void; setActive(on: boolean): void;
  /** The main eye answers, when the sound goes on. */ greet(): Promise<void>;
  /** For the keyboard: goes some eyes to the left or right and says where that one is. */ walk(by: number): Spot;
  /** The eye of the keyboard answers. */ press(): void; dispose(): void;
};
/** The hint, in seconds after the wall is there: the main eye does once what it does when it is touched. */
const hints = [3, 12];
/** How far down the scene, from 0 to 1, the wall lets go of the hand, and where its buttons are gone. */
const letGo = .03, buttonsGone = .1;
/** Half of 44 pixels: a finger needs no better aim than that. */
const finger = 22;

export async function playEyes(pin: HTMLElement, canvas: HTMLCanvasElement, layout: Layout): Promise<EyePlay> {
  const wall = await createEyeWall(canvas, layout), list = eyes[layout], copy = pin.querySelector('.hero-copy')!, off = new AbortController(), quiet = { signal: off.signal, passive: true };
  let voice: EyesSound | undefined, faces: EyeVoice[] = [], loading: Promise<void> | undefined, resting = false;
  const load = () => loading ??= import('./eyes-sound').then(({ createEyesSound, tune }) => { voice = createEyesSound(instrument); faces = tune(list).map((note, i) => ({ note, r: list[i][2], side: 0 })); }).catch(() => { loading = undefined; });
  const ready = () => { if (isOn()) void load(); }, deaf = listen(ready); ready();
  /** The face of an eye, on the side of the screen where it is now. */
  const face = (i: number) => { faces[i].side = wall.spots()[i].x / canvas.clientWidth * 2 - 1; return faces[i]; };
  const say = async (i: number, act: Act) => {
    await Promise.all([wake(), load()]); if (!voice) return;
    voice.poke(face(i), act);
    if (act.boo) voice.peekaboo(faces.map((_, k) => face(k)), act.boo); else for (const { k, wait } of act.seen) voice.glance(face(k), wait);
  };
  const answer = (i: number, how?: 'held' | 'hint') => { const act = wall.poke(i, how); if (act && isOn()) void say(i, act); };

  // Any sign of a hand cancels the hint. A browser also reports a move when the page changes under a pointer that lies still.
  const timers = hints.map((s) => setTimeout(() => { if (!resting) wall.poke(0, 'hint'); }, s * 1000));
  const cancel = (e: Event) => { if (!(e instanceof PointerEvent) || e.type !== 'pointermove' || e.movementX || e.movementY) timers.forEach(clearTimeout); };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll']) window.addEventListener(type, cancel, quiet);

  type Hand = { id: number; mouse: boolean; x: number; y: number; eye: number; timers: ReturnType<typeof setTimeout>[]; held: boolean; strokes: boolean };
  let hand: Hand | null = null, last = 0; const stroked = new Map<number, number>();
  const words = (e: Event) => !!(e.target as Element).closest('a, button');
  const find = (e: PointerEvent) => wall.find(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : finger);
  const hover = (i: number) => { wall.hover(i); pin.style.cursor = i < 0 ? '' : 'pointer'; };
  /** Takes the hand off the lid. */
  const lift = () => { if (!hand) return; hand.timers.forEach(clearTimeout); if (hand.eye >= 0) wall.press(hand.eye, 0); };
  const drop = () => { lift(); hand = null; };
  const down = (e: PointerEvent) => {
    drop(); // Also a hand whose release never came.
    if (!e.isPrimary || e.button || resting || words(e)) return; // Two fingers zoom.
    const mouse = e.pointerType === 'mouse', eye = find(e), h: Hand = hand = { id: e.pointerId, mouse, x: e.clientX, y: e.clientY, eye, timers: [], held: false, strokes: false };
    if (mouse) pin.setPointerCapture(e.pointerId);
    wall.look(e.clientX, e.clientY); if (eye < 0) return;
    // A finger may be about to scroll, so the lid waits a moment.
    if (mouse) wall.press(eye, .45); else h.timers.push(setTimeout(() => wall.press(eye, .45), 110));
    h.timers.push(setTimeout(() => { h.held = true; wall.press(eye, 1); }, 500));
  };
  const move = (e: PointerEvent) => {
    if (resting) return;
    if (hand?.mouse && e.pointerId === hand.id && !e.buttons) drop();
    if (!hand || e.pointerId !== hand.id) { if (e.pointerType === 'mouse') hover(words(e) ? -1 : find(e)); return; }
    const eye = find(e), dx = Math.abs(e.clientX - hand.x), dy = Math.abs(e.clientY - hand.y);
    // A mouse strokes as soon as it reaches another eye, a finger when it goes sideways.
    if (!hand.strokes && (hand.mouse ? eye >= 0 && eye !== hand.eye : dx > 12 && dx > dy * 1.5)) { lift(); hand.strokes = true; }
    const now = e.timeStamp; if (!hand.strokes || eye < 0 || now - last < 80 || now - (stroked.get(eye) ?? -1e4) < 600) return;
    last = now; stroked.set(eye, now); wall.stroke(eye); if (isOn()) voice?.stroke(face(eye));
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== hand?.id) return;
    const { eye, held, strokes, mouse, x, y } = hand, there = !strokes && eye >= 0 && find(e) === eye && (mouse || Math.hypot(e.clientX - x, e.clientY - y) < 24); drop(); void wake(); if (there) answer(eye, held ? 'held' : undefined);
  };
  const lost = (e: PointerEvent) => { if (e.pointerId === hand?.id) drop(); };
  // A long press is ours, not the start of a menu. The menu of a mouse swallows the release.
  const menu = (e: Event) => { if (hand?.mouse) drop(); else if (hand) e.preventDefault(); };
  const on = <K extends keyof HTMLElementEventMap>(type: K, run: (e: HTMLElementEventMap[K]) => void) => pin.addEventListener(type, run, { signal: off.signal });
  on('pointerdown', down); on('pointermove', move); on('pointerup', up); on('pointercancel', lost); on('lostpointercapture', lost); on('pointerleave', () => hover(-1)); on('contextmenu', menu);

  // The eyes follow a mouse wherever it is, and a finger while it is on the wall.
  const look = (e: PointerEvent) => { if (e.pointerType === 'mouse' || pin.contains(e.target as Node)) wall.look(e.clientX, e.clientY); };
  // A finger that lets go counts as near for a moment longer, so that a tap is answered too.
  const leave = (e: PointerEvent) => { if (e.type === 'pointerleave' || e.pointerType !== 'mouse') wall.leave(e.pointerType === 'mouse' ? 0 : .9); };
  window.addEventListener('pointermove', look, quiet); window.addEventListener('pointerup', leave, quiet); window.addEventListener('pointercancel', leave, quiet); document.documentElement.addEventListener('pointerleave', leave, quiet);

  let walker = 0;
  /** The eyes that the keyboard can reach, from left to right: on the screen and clear of the title. */
  const reachable = () => { const top = copy.getBoundingClientRect().bottom; return wall.spots().map((s, i) => ({ ...s, i })).filter((s) => !s.i || (s.x > 0 && s.x < canvas.clientWidth && s.y > top && s.y < Math.min(innerHeight, canvas.clientHeight))).sort((a, b) => a.x - b.x); };
  return {
    follow: (tell) => wall.follow(tell),
    dive(scrolled, zoom) {
      wall.dive(zoom); enter(pin, scrolled < buttonsGone);
      if (scrolled > letGo === resting) return;
      resting = !resting; if (resting) { drop(); hover(-1); voice?.hush(); }
    },
    tap(e) { const eye = words(e) ? -1 : find(e); if (eye >= 0) { timers.forEach(clearTimeout); wall.look(e.clientX, e.clientY); answer(eye); wall.leave(.9); } },
    setActive(on) { wall.setActive(on); },
    async greet() { await load(); answer(0, 'hint'); },
    walk(by) { const row = reachable(), k = row.findIndex((s) => s.i === walker), to = row[Math.min(row.length - 1, Math.max(0, (k < 0 ? row.findIndex((s) => !s.i) : k) + by))]; walker = to.i; return to; },
    press() { const { x, y } = wall.spots()[walker]; wall.look(x, y); answer(walker); wall.leave(.9); },
    dispose() { off.abort(); timers.forEach(clearTimeout); drop(); hover(-1); deaf(); enter(pin, false); voice?.hush(); wall.dispose(); },
  };
}
