// The panorama a street showed at its restart point by number, as the pins name it: the original
// manifest's entries are the restart points in order, and one without a patch shows the opening. The
// game now draws a restart point that looks different as a picture of its own, <street>-<entry>.
import { originalPictureOf } from '../original-artwork.mjs';
import { readFileSync } from 'node:fs';
import { SHIPPED_PANORAMAS } from '../shipped-panoramas.mjs';

const directory = new URL('../../assets/original-panoramas/', import.meta.url);

export function recordedPanorama(name, checkpoint) {
  let entries;

  try {
    // A dusk repaint keeps the original's layout, so its restart points are the original manifest's.
    const original = originalPictureOf(name);

    ({ entries } = JSON.parse(readFileSync(new URL(`${original}.json`, directory))));
  } catch {
    return undefined;
  }

  const [entryName, entry] = Object.entries(entries)[checkpoint] ?? [];

  if (entry === undefined) {
    return undefined;
  }

  const shown = entry.patch ? `${name}-${entryName}` : name;

  return (
    SHIPPED_PANORAMAS.get(shown) ??
    (() => {
      throw new RangeError(`No panorama '${shown}'`);
    })()
  );
}
