// The layouts of the original's five street pictures (tests/assets/street-layouts): their sizes, restart
// points and redrawn rectangles, and the original picture each street showed.
import { readdirSync, readFileSync } from 'node:fs';

export const STREET_LAYOUTS = new URL('../assets/street-layouts/', import.meta.url);

/**
 * Each original street picture as its layout describes it: the opening's size, and for each restart
 * point that redrew a rectangle of it (a patch, the original's way), that rectangle.
 */
export function originalStreetPictures() {
  return readdirSync(STREET_LAYOUTS)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, STREET_LAYOUTS)));

      return {
        name: filename.replace(/\.json$/, ''),
        opening: street.size,
        patches: Object.entries(street.entries)
          .filter(([, entry]) => entry.patch)
          .map(([entry, { patch }]) => ({ entry, ...patch })),
      };
    });
}

/** The original picture each street showed, by street number: streets 6 to 10 showed those of 1 to 5. */
const ORIGINAL_STREET_PICTURES = [
  'grey-stoops',
  'brick-rowhouses',
  'park-fence',
  'brick-shopfronts',
  'poster-walls',
];

/**
 * The original picture a shipped one stands for: the game draws a picture of its own for each street
 * (`street-<n>`, a restart point `street-<n>-<entry>`; once `dusk-<original>`), the recordings the original's.
 */
export function originalPictureOf(name) {
  const street = /^street-(\d+)(-.+)?$/.exec(name);

  if (street) {
    return ORIGINAL_STREET_PICTURES[(Number(street[1]) - 1) % 5] + (street[2] ?? '');
  }

  return name.replace(/^dusk-/, '');
}

/** The original's pictures under every name a build gives them: its own, `dusk-` ones and `street-<n>`. */
export function withDuskNames(panoramas) {
  const names = [];

  for (let street = 1; street <= 10; street++) {
    const original = ORIGINAL_STREET_PICTURES[(street - 1) % 5];

    for (const [name] of panoramas) {
      if (name === original || name.startsWith(`${original}-`)) {
        names.push([`street-${street}${name.slice(original.length)}`, name]);
      }
    }
  }

  return new Map([
    ...panoramas,
    ...[...panoramas].map(([name, panorama]) => [`dusk-${name}`, panorama]),
    ...names.map(([shipped, name]) => [shipped, panoramas.get(name)]),
  ]);
}
