// The layouts of the five street pictures (tests/assets/street-layouts): their sizes, restart
// points and redrawn rectangles, and the layout picture each street shows.
import { readdirSync, readFileSync } from 'node:fs';

export const STREET_LAYOUTS = new URL('../assets/street-layouts/', import.meta.url);

/**
 * Each layout picture as its layout describes it: the opening's size, and for each restart
 * point that redrew a rectangle of it (a patch), that rectangle.
 */
export function layoutPictures() {
  return readdirSync(STREET_LAYOUTS)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, STREET_LAYOUTS)));

      return {
        name: filename.replace(/\.json$/, ''),
        // The layout measures the area below the panel. The art reaches the top of the screen.
        opening: { width: street.size.width, height: street.origin.y + street.size.height },
        patches: Object.entries(street.entries)
          .filter(([, entry]) => entry.patch)
          .map(([entry, { patch }]) => ({ entry, ...patch, y: street.origin.y + patch.y })),
      };
    });
}

/** The layout picture each street shows, by street number: streets 6 to 10 show those of 1 to 5. */
const LAYOUT_PICTURES = [
  'grey-stoops',
  'brick-rowhouses',
  'park-fence',
  'brick-shopfronts',
  'poster-walls',
];

/** Map street and checkpoint artwork names to the five underlying layout specifications. */
export function layoutPictureOf(name) {
  const street = /^street-(\d+)(-.+)?$/.exec(name);

  if (street) {
    return LAYOUT_PICTURES[(Number(street[1]) - 1) % 5] + (street[2] ?? '');
  }

  return name.replace(/^dusk-/, '');
}

/** The layout pictures under every name a build gives them: its own, `dusk-` ones and `street-<n>`. */
export function withDuskNames(panoramas) {
  const names = [];

  for (let street = 1; street <= 10; street++) {
    const layout = LAYOUT_PICTURES[(street - 1) % 5];

    for (const [name] of panoramas) {
      if (name === layout || name.startsWith(`${layout}-`)) {
        names.push([`street-${street}${name.slice(layout.length)}`, name]);
      }
    }
  }

  return new Map([
    ...panoramas,
    ...[...panoramas].map(([name, panorama]) => [`dusk-${name}`, panorama]),
    ...names.map(([shipped, name]) => [shipped, panoramas.get(name)]),
  ]);
}
