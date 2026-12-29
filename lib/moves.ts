import type { Move } from './film';
import data from './moves.json';

type Box = { left: number; top: number; width: number; height: number };
type Entry = { image: string; frames: number; loop: boolean; size: number[]; small: number[]; reverse?: boolean; undoes?: boolean; crops: Partial<Record<'page' | 'tall' | 'card' | 'wide', Box>> };

/**
 * The film that belongs to an image, for components that render on the server: lib/moves.json also holds the render calls,
 * which the browser has no use for. `box` places the film on the picture, `tall` on its upright version.
 */
export function moveOf(image: string, crop: 'page' | 'card' | 'wide') {
  const found = Object.entries(data as Record<string, Entry>).find(([, m]) => m.image === image);
  if (!found) return undefined;
  const [scene, m] = found, box = m.crops[crop], tall = m.crops.tall;
  if (!box) return undefined;
  const move: Move = { folder: scene === 'opening' ? '/visuals/face' : `/visuals/moves/${scene}`, count: m.frames, sizes: [m.small[0], m.size[0], m.size[0] * 1.5], shape: m.size[1] / m.size[0], loop: m.loop, reverse: m.reverse, undoes: m.undoes };
  const place = (b: Box, end = '') => Object.fromEntries(Object.entries(b).map(([side, v]) => [`--${side}${end}`, v + '%']));
  return { move, style: { ...place(box), ...(tall && crop !== 'card' ? place(tall, '-tall') : {}) } as React.CSSProperties };
}
