// The panorama a street showed at its restart point by number, as the pins name it: the manifest's
// entries are the restart points in order, and one without a patch shows the opening. The game
// now asks for the opening or a named patch.
import { readFileSync } from 'node:fs';
import { panoramaOf } from '../../../dist/game/rendering/scene/panorama.js';
import { BUNDLED_ARTWORK } from '../../../dist/resources.js';

const directory = new URL('../../../assets/graphics/panoramas/', import.meta.url);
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

  return entry.patch ? panoramaOf(panoramas, name, entryName) : panoramaOf(panoramas, name);
}
