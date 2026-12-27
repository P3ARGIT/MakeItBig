/**
 * Plays a rendered sequence on a canvas, as a film that the scroll position turns. Nothing is fetched until the visitor comes
 * near. Then a few frames spread over the whole film come first, so that it already moves, and the ones in between follow
 * after the images that matter more (see `framesAfter`).
 */
export type Frames = {
  /** Shows moment `at`, from 0 to 1. A frame that is still under way is replaced by the nearest one that is there. */
  show(at: number): void; dispose(): void;
};
type Options = {
  /** How many frames there are, and the address of frame `i`, counted from 0, in one of the `sizes`. */
  count: number; file: (i: number, size: number) => string;
  /** The widths that were rendered, small to large, and height divided by width. */
  sizes: number[]; shape?: number;
  /** Loading starts when this element is less than `margin` screens away. */
  near: Element; margin?: number;
  /** Called once, when the canvas has its first picture. */
  onFirst?: () => void;
};

let before: Promise<unknown> = Promise.resolve();
/** The bulk of every sequence waits for this, for at most four seconds. */
export const framesAfter = (images: Promise<unknown>) => { before = Promise.race([Promise.allSettled([before, images]), new Promise((go) => setTimeout(go, 4000))]); };

/** The smallest size that still looks sharp in motion; a moving picture may be drawn 1.6 times too large. */
export const pickSize = (sizes: number[], shown: number) => sizes.find((s) => s >= shown * Math.min(devicePixelRatio, 2) / 1.6) ?? sizes[sizes.length - 1];

export function playFrames(canvas: HTMLCanvasElement, { count, file, sizes, shape = 1, near, margin = .6, onFirst }: Options): Frames {
  const pen = canvas.getContext('2d'), size = pickSize(sizes, canvas.clientWidth), ready: (HTMLImageElement | undefined)[] = [], asked = new Set<number>();
  let wanted = 0, drawn = -1, gone = false;
  canvas.width = size; canvas.height = Math.round(size * shape);
  const draw = () => {
    let best = -1;
    ready.forEach((_, i) => { if (best < 0 || Math.abs(i - wanted) < Math.abs(best - wanted)) best = i; });
    if (!pen || best < 0 || best === drawn) return;
    pen.drawImage(ready[best]!, 0, 0, canvas.width, canvas.height);
    const first = drawn < 0; drawn = best; if (first) onFirst?.();
  };
  // Decoding happens before a frame counts as ready, so that drawing it never holds up the scroll.
  const load = (i: number) => {
    asked.add(i); const image = new Image(); image.src = file(i, size);
    return image.decode().then(() => { if (!gone) { ready[i] = image; draw(); } }, () => {});
  };
  const round = (step: number) => {
    const list = [count - 1]; for (let i = 0; i < count; i += step) list.push(i);
    return Promise.all(list.filter((i, k) => !asked.has(i) && list.indexOf(i) === k).map(load));
  };
  const start = async () => {
    let step = 2 ** Math.max(0, Math.floor(Math.log2(count / 4)));
    await round(step); await before;
    while (step > 1 && !gone) await round(step /= 2);
  };
  const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); void start(); } }, { rootMargin: `${margin * 100}% 0px` });
  watch.observe(near);
  return {
    show(at) { wanted = Math.round(Math.min(1, Math.max(0, at)) * (count - 1)); draw(); },
    dispose() { gone = true; watch.disconnect(); ready.length = 0; },
  };
}
