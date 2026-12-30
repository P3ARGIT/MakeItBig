import Film from './film';
import type { plays } from '@/lib/film';
import { moveOf } from '@/lib/moves';

/**
 * A picture that fills its frame from the bottom up, like `object-fit: cover`, with its film exactly on top. The frame needs
 * `container-type: size`. An image without a film in lib/moves.json simply stands still.
 */
export default function Stage({ image, crop, play, children }: { image: string; crop: 'page' | 'card' | 'wide'; play: keyof typeof plays; children: React.ReactNode }) {
  const film = moveOf(image, crop);
  return <div className="stage" style={film?.style}>{children}{film && <Film move={film.move} play={play} />}</div>;
}
