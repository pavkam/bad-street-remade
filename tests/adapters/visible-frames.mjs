import { game } from '../../dist/game/game.js';

/**
 * Older tapes sample the visible picture on every frame, including holds. Observe each real
 * presentation (including both pictures of a shake) and sample the last picture on a quiet tick.
 * The game's screen stays untouched until the next draw.
 */
export function recordedGame({ renderer, onBoundary, ...options }) {
  let picture;
  let changed = false;

  return game({
    ...options,
    renderer: {
      render(image) {
        changed = true;
        picture = image;
        renderer.render(image);
      },
    },
    onBoundary(name, current) {
      if (name === 'frame.before') {
        changed = false;
      } else if (name === 'frame.after' && !changed) {
        renderer.render(picture);
      }

      onBoundary(name, current);
    },
  });
}
