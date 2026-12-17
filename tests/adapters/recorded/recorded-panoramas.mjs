// The panorama a street showed at its restart point by number, as the pins name it: the original
// manifest's entries are the restart points in order, and one without a patch shows the opening. The
// game now draws a restart point that looks different as a picture of its own, <street>-<entry>.
import { readFileSync } from 'node:fs';
import { panoramaOf } from '../../../dist/rendering/panorama.js';
import { BUNDLED_ARTWORK } from '../../../dist/rendering/artwork.js';

const directory = new URL('../../assets/original-panoramas/', import.meta.url);
const { panoramas } = BUNDLED_ARTWORK;

export function recordedPanorama(name, checkpoint) {
  let entries;

  try {
    ({ entries } = JSON.parse(readFileSync(new URL(`${name}.json`, directory))));
  } catch {
    return undefined;
  }

  const [entryName, entry] = Object.entries(entries)[checkpoint] ?? [];

  if (entry === undefined) {
    return undefined;
  }

  return panoramaOf(panoramas, entry.patch ? `${name}-${entryName}` : name);
}
