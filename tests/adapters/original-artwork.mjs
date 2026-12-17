// The game's artwork with the street backgrounds the DOS recordings were made with
// (tests/assets/original-panoramas): what every comparison with a recording, a pinned picture or
// another build draws, so that a repainted background in assets/ does not change what they compare.
import { Panorama } from '../../dist/game/rendering/panorama.js';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { readStreetPictures } from '../../tools/build/panorama-artwork.mjs';

export const ORIGINAL_PANORAMAS = new URL('../assets/original-panoramas/', import.meta.url);

/**
 * The original backgrounds as the game holds its own: by name, the opening and each patched restart
 * point. `PanoramaClass` is the class of the build that draws them (another build's in the journeys).
 */
export function originalPanoramas(PanoramaClass = Panorama) {
  return new Map(
    readStreetPictures(ORIGINAL_PANORAMAS).map(({ name, width, height, opening, patches }) => [
      name,
      {
        opening: new PanoramaClass(width, height, opening),
        patched: new Map(
          Object.entries(patches).map(([entry, patch]) => [
            entry,
            new PanoramaClass(width, height, opening, patch),
          ]),
        ),
      },
    ]),
  );
}

/** The shipped artwork, its streets the original ones. */
export const ORIGINAL_ARTWORK = { ...BUNDLED_ARTWORK, panoramas: originalPanoramas() };
