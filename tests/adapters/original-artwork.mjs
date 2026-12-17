// The game's artwork with the street backgrounds the DOS recordings were made with
// (tests/assets/original-panoramas): what every comparison with a recording, a pinned picture or
// another build draws, so that a repainted background in assets/ does not change what they compare.
import { readdirSync, readFileSync } from 'node:fs';
import { bitmapOf } from '../../dist/artwork/pictures.js';
import { BUNDLED_ARTWORK } from '../../dist/artwork/bundled-artwork.js';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

export const ORIGINAL_PANORAMAS = new URL('../assets/original-panoramas/', import.meta.url);

/** A picture of the original set: its size, numbers and the colours its file gives them. */
function originalPicture(filename) {
  return decodeIndexedPng(
    new Uint8Array(readFileSync(new URL(filename, ORIGINAL_PANORAMAS))),
    filename,
  );
}

/**
 * Each original street picture as its manifest describes it: the opening, and for each restart point
 * that redraws a rectangle of it (a patch, the original's way), that rectangle and its picture.
 */
export function originalStreetPictures() {
  return readdirSync(ORIGINAL_PANORAMAS)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, ORIGINAL_PANORAMAS)));

      return {
        name: filename.replace(/\.json$/, ''),
        opening: originalPicture(street.image),
        patches: Object.entries(street.entries)
          .filter(([, entry]) => entry.patch)
          .map(([entry, { patch }]) => ({
            entry,
            ...patch,
            picture: originalPicture(patch.image),
          })),
      };
    });
}

/**
 * The original backgrounds as a build holds its own. `PanoramaClass` is the class an older
 * build draws them with (before 2026-12-18); today one is a picture like any other. Today a restart point that looks different is a whole
 * picture of its own, `<street>-<entry>`, the opening with the patch painted in. Two older forms remain
 * for comparing with an older build: `patched` gives each street its opening and the patched restart
 * points (before 2026-12-17), and `numbers` keeps the files' numbers (before pictures held colours).
 */
export function originalPanoramas(
  PanoramaClass,
  { numbers = false, patched = false } = {},
) {
  const pixelsOf = ({ width, height, pixels, palette }) =>
    numbers ? pixels : bitmapOf(width, height, pixels, palette).pixels;
  const streets = originalStreetPictures();
  const panorama = (width, height, pixels) =>
    PanoramaClass ? new PanoramaClass(width, height, pixels) : { width, height, pixels };

  if (patched) {
    return new Map(
      streets.map(({ name, opening, patches }) => {
        const openingPixels = pixelsOf(opening);
        const make = (patch) =>
          new PanoramaClass(opening.width, opening.height, openingPixels, patch);

        return [
          name,
          {
            opening: make(),
            patched: new Map(
              patches.map(({ entry, x, y, width, height, picture }) => [
                entry,
                make({ x, y, width, height, pixels: pixelsOf(picture) }),
              ]),
            ),
          },
        ];
      }),
    );
  }

  return new Map(
    streets.flatMap(({ name, opening, patches }) => [
      [name, panorama(opening.width, opening.height, pixelsOf(opening))],
      ...patches.map(({ entry, x, y, width, height, picture }) => {
        const pixels = Uint8Array.from(opening.pixels);

        for (let row = 0; row < height; row++) {
          pixels.set(
            picture.pixels.subarray(row * width, (row + 1) * width),
            (y + row) * opening.width + x,
          );
        }

        return [
          `${name}-${entry}`,
          panorama(opening.width, opening.height, pixelsOf({ ...opening, pixels })),
        ];
      }),
    ]),
  );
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

/** The original's sprites (tests/assets/original-sprites), doubled as the game stores them, by pose name. */
export const ORIGINAL_SPRITES = new URL('../assets/original-sprites/', import.meta.url);

function originalSprites() {
  return new Map(
    readdirSync(ORIGINAL_SPRITES, { recursive: true })
      .filter((file) => file.endsWith('.png'))
      .map((file) => {
        const { width, height, pixels, palette, transparent } = decodeIndexedPng(
          readFileSync(new URL(file, ORIGINAL_SPRITES)),
          file,
        );

        return [file.replace(/\.png$/, ''), bitmapOf(width, height, pixels, palette, transparent)];
      }),
  );
}

/** The shipped artwork with the original's streets and sprites: what the recordings were drawn with. */
export const ORIGINAL_ARTWORK = {
  ...BUNDLED_ARTWORK,
  sprites: originalSprites(),
  panoramas: withDuskNames(originalPanoramas()),
};
