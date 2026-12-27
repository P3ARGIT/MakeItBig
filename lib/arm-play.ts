import { createArmLight, lampsOf, shapeOf, type ArmLight } from './arm-light';
import { createArmSound, notes } from './arm-sound';
import { createArmWave } from './arm-wave';
import { isThrifty } from './frames';
import { isStill, watchScene } from './scene';

/** Ties the arm together: scroll, pointer, finger and keys move one row of numbers, which the light and the sound follow. */
export type ArmPlay = { /** Returns whether the key means something here. */ press(key: string): boolean; toggleSound(): void; dispose(): void };
type Parts = { /** Holds the pictures. */ box: HTMLElement; /** Catches pointer and finger. */ area: HTMLElement; paper: HTMLCanvasElement; /** The unlit arm, for visitors without motion. */ off: HTMLImageElement; onSound: (on: boolean) => void; onWalk: (lamp: number) => void };

const steps: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -999, End: 999 };

export function playArm({ box, area, paper, off, onSound, onWalk }: Parts): ArmPlay {
  const scene = box.closest<HTMLElement>('.scene')!, tall = matchMedia('(max-aspect-ratio: 31/50)').matches, layout = tall ? 'tall' : 'wide', lamps = lampsOf(layout), shape = shapeOf(layout), n = lamps.length;
  const voice = createArmSound({ onChange: onSound });
  // The size of a lamp decides its note, its place on the screen the side it sounds from.
  const large = Math.log(lamps[0].r), small = Math.log(lamps[n - 1].r), noteOf = lamps.map((l) => Math.round((notes - 1) * Math.min(1, Math.max(0, (large - Math.log(l.r)) / (large - small)))));
  const play = (i: number, strength: number) => voice.play(noteOf[i], strength, (lamps[i].x * box.clientWidth + box.offsetLeft) / innerWidth * 2 - 1);
  const wave = createArmWave(lamps, shape, play);
  let light: ArmLight | null = null, flat = isStill() || isThrifty(), seen = false, gone = false, raf = 0, last = 0, slow = 0, late = 0, walk = 0;

  // Still: the poster, which a tap fades to the unlit arm and back.
  let lit = true, faded = -1e4, fade: Animation | undefined;
  const swap = () => {
    if (performance.now() - faded < 700) return;
    faded = performance.now(); lit = !lit; if (!off.src) off.src = `/visuals/arm/${tall ? 'tall-off-1080' : 'wide-off-1200'}.webp`;
    fade?.cancel(); off.style.opacity = lit ? '0' : '1'; void off.decode().catch(() => {}).then(() => { if (!gone) fade = off.animate({ opacity: lit ? [1, 0] : [0, 1] }, { duration: 400, easing: 'ease' }); });
  };

  const frame = (now: number) => {
    raf = 0; if (gone || flat || !light || !seen) return;
    const gap = now - last; if (wave.calm && gap < 30) { raf = requestAnimationFrame(frame); return; }
    last = now; const drawn = wave.step(gap / 1000);
    if (drawn) light.draw(wave.values);
    // A graphics chip that cannot keep up gets fewer pixels to draw.
    slow = !wave.calm && gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24) { light.ease(); slow = 0; }
    if (wave.awake) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && !flat && light && seen) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  const give = () => { flat = true; scene.classList.remove('live'); cancelAnimationFrame(raf); };

  if (!flat) void createArmLight(paper, layout).then((made) => {
    if (gone) { made.dispose(); return; }
    light = made; wave.step(.001); light.draw(wave.values); scene.classList.add('live'); wake();
  }).catch(give);
  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting; if (seen) wake();
    if (entry.intersectionRatio < .35) voice.stop();
  }, { threshold: [0, .35] });
  watch.observe(area);
  const stop = flat ? () => {} : watchScene(scene, (p) => { wave.power(-.15 + 1.17 * Math.min(1, Math.max(0, (p - .04) / .7))); wake(); });
  paper.addEventListener('webglcontextlost', give);

  const spot = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, (e.pointerType === 'mouse' ? 14 : 26) / r.width] as const; };
  const strike = (x: number, y: number) => { const i = wave.nearest(x, y); walk = i; onWalk(i + 1); if (flat) { play(i, .8); swap(); } else { wave.strike(i, .9); wake(); } };
  const move = (e: PointerEvent) => { const [x, y, reach] = spot(e); if (flat) return; wave.touch(x, y, reach); wake(); };
  // A finger may be about to scroll: the lamp lights at once, the note waits until it is clear that this is a tap.
  let begun: { x: number; y: number; at: readonly [number, number, number] } | null = null;
  const hit = () => { clearTimeout(late); if (begun) strike(begun.at[0], begun.at[1]); begun = null; };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    move(e); const at = spot(e);
    if (e.pointerType === 'mouse') { strike(at[0], at[1]); return; }
    begun = { x: e.clientX, y: e.clientY, at }; clearTimeout(late); if (!flat) late = window.setTimeout(hit, 110);
  };
  const slide = (e: PointerEvent) => { if (begun && Math.hypot(e.clientX - begun.x, e.clientY - begun.y) > 9) { begun = null; clearTimeout(late); } move(e); };
  const end = (e: PointerEvent) => { if (e.type === 'pointerup') hit(); else { begun = null; clearTimeout(late); } if (e.type !== 'pointerup' || e.pointerType !== 'mouse') wave.leave(); };
  const ends = ['pointerup', 'pointercancel', 'pointerleave'] as const;
  area.addEventListener('pointerdown', down); area.addEventListener('pointermove', slide, { passive: true }); ends.forEach((type) => area.addEventListener(type, end));

  const press = (key: string) => {
    if (key !== 'Enter' && key !== ' ' && !(key in steps)) return false;
    walk = Math.min(n - 1, Math.max(0, walk + (steps[key] ?? 0))); onWalk(walk + 1);
    if (flat) { play(walk, .7); if (!(key in steps)) swap(); } else { wave.strike(walk, .7); wake(); }
    return true;
  };
  const dispose = () => {
    gone = true; stop(); watch.disconnect(); cancelAnimationFrame(raf); clearTimeout(late); scene.classList.remove('live'); paper.removeEventListener('webglcontextlost', give); light?.dispose(); voice.dispose();
    area.removeEventListener('pointerdown', down); area.removeEventListener('pointermove', slide); ends.forEach((type) => area.removeEventListener(type, end));
  };
  return { press, toggleSound() { if (voice.running) voice.stop(.4); else void voice.start(); }, dispose };
}
