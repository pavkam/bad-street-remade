import built from 'badstr:artwork';
import type { ActorFamily } from './game/actors/families.js';
import { Panorama, type Panoramas } from './game/rendering/scene/panorama.js';

export interface IndexedBitmap {
  readonly width: number;
  readonly height: number;
  /** One palette index per pixel (`assets/graphics/palette.json`), row by row. */
  readonly pixels: Uint8Array;
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly IndexedBitmap[];
  splash: Uint8Array;
  title: IndexedBitmap;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, IndexedBitmap>;
  /** The status panel's bar pieces, by name (`HudPicture`). */
  hud: ReadonlyMap<string, IndexedBitmap>;
  /** Every street picture, by its name (`assets/graphics/panoramas`). */
  panoramas: Panoramas;
}

/** Where one picture's pixels are in the blob of a built module, and its size. */
interface PictureEntry {
  readonly width: number;
  readonly height: number;
  /** The first pixel's place in `data`. */
  readonly offset: number;
}

/** What the build emits for a set of pictures (tools/build/picture-pack.mjs): one blob and where to find things in it. */
interface BuiltPictures {
  readonly data: Uint8Array;
}

/** The pictures of the build's artwork module: the shipped game (tools/build/shipped-artwork.mjs). */
export interface BuiltArtwork extends BuiltPictures {
  readonly glyphs: readonly PictureEntry[];
  readonly sprites: Readonly<Record<string, PictureEntry>>;
  readonly hud: Readonly<Record<string, PictureEntry>>;
  readonly panoramas: Readonly<
    Record<
      string,
      {
        readonly opening: PictureEntry;
        readonly patches: Readonly<
          Record<string, PictureEntry & { readonly x: number; readonly y: number }>
        >;
      }
    >
  >;
  readonly splash: { readonly offset: number; readonly length: number };
  readonly title: PictureEntry;
}

/** What `badstr:pictures:<name>` is: a family's pictures by image name, over one blob. */
export interface BuiltFamilyPictures extends BuiltPictures {
  readonly pictures: Readonly<Record<string, PictureEntry>>;
}

/** A picture of a built module, its pixels a view of the module's blob. */
function pictureOf(module: BuiltPictures, entry: PictureEntry): IndexedBitmap {
  return {
    width: entry.width,
    height: entry.height,
    pixels: module.data.subarray(entry.offset, entry.offset + entry.width * entry.height),
  };
}

/** The pictures a family brings, by image name (`badstr:pictures:<name>`, built from its folder). */
export function pictureRecord(
  module: BuiltFamilyPictures,
): Readonly<Record<string, IndexedBitmap>> {
  return Object.fromEntries(
    Object.entries(module.pictures).map(([name, entry]) => [name, pictureOf(module, entry)]),
  );
}

/** The game's own pictures, as the build decoded them. */
export function artworkOf(module: BuiltArtwork): GameArtwork {
  return {
    glyphs: module.glyphs.map((entry) => pictureOf(module, entry)),
    splash: module.data.subarray(module.splash.offset, module.splash.offset + module.splash.length),
    title: pictureOf(module, module.title),
    sprites: new Map(
      Object.entries(module.sprites).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
    hud: new Map(
      Object.entries(module.hud).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
    panoramas: new Map(
      Object.entries(module.panoramas).map(([name, { opening, patches }]) => {
        const { width, height, pixels } = pictureOf(module, opening);

        return [
          name,
          {
            opening: new Panorama(width, height, pixels),
            patched: new Map(
              Object.entries(patches).map(([entry, { x, y, ...picture }]) => [
                entry,
                new Panorama(width, height, pixels, { x, y, ...pictureOf(module, picture) }),
              ]),
            ),
          },
        ];
      }),
    ),
  };
}

export const BUNDLED_ARTWORK: GameArtwork = artworkOf(built);

/**
 * The sprite pictures a game draws: the shipped ones and the bitmaps each family brings. A picture
 * named like another is an error naming it.
 */
export function spritesWithPictures(
  shipped: ReadonlyMap<string, IndexedBitmap>,
  families: readonly ActorFamily[],
): ReadonlyMap<string, IndexedBitmap> {
  const brought = families.flatMap(({ pictures = {} }) => Object.entries(pictures));

  if (brought.length === 0) {
    return shipped;
  }

  const sprites = new Map(shipped);

  for (const [name, bitmap] of brought) {
    if (sprites.has(name)) {
      throw new Error(`The picture ${name} is brought twice`);
    }

    sprites.set(name, bitmap);
  }

  return sprites;
}
