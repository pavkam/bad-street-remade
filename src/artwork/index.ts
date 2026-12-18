import built from 'badstr:artwork';
import { colourOf, SCREEN_COLOURS } from '../rendering/colour.js';
import type { Picture, Size } from '../rendering/index.js';
import { requiredAt } from '../utils.js';

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly Picture[];
  splash: Picture;
  title: Picture;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Picture>;
  /** The status panel's bar pieces, by name (`HudPictureName`). */
  hud: ReadonlyMap<string, Picture>;
  /** Street pictures drawn in place of the streets' own, by the street picture's name; a game without them draws the streets'. */
  panoramas?: ReadonlyMap<string, Picture>;
}

/** Where one picture's pixels are in the blob of a built module, its size and its colours. */
export interface PictureEntry extends Size {
  /** The first pixel's place in `data`. */
  readonly offset: number;
  /** The colour (0xRRGGBB) of each number its pixels hold. */
  readonly colours: readonly number[];
  /** The palette index of transparent pixels, if any. */
  readonly transparent?: number;
}

/** What the build emits for a set of pictures (tools/build/picture-pack.mjs): one blob and where to find things in it. */
export interface BuiltPictures {
  readonly data: Uint8Array;
}

/** What `badstr:pictures:<name>` is: a family's pictures by image name, over one blob. */
export interface BuiltFamilyPictures extends BuiltPictures {
  readonly pictures: Readonly<Record<string, PictureEntry>>;
}

/** The pictures of the build's artwork module: the shipped game (tools/build/shipped-artwork.mjs). */
export interface BuiltArtwork extends BuiltPictures {
  readonly glyphs: readonly PictureEntry[];
  readonly sprites: Readonly<Record<string, PictureEntry>>;
  readonly hud: Readonly<Record<string, PictureEntry>>;
  readonly splash: PictureEntry;
  readonly title: PictureEntry;
}

/** A picture of a built module: its numbers in the module's blob, turned into its colours. */
export function pictureOf(module: BuiltPictures, entry: PictureEntry): Picture {
  return bitmapOf(
    entry.width,
    entry.height,
    module.data.subarray(entry.offset, entry.offset + entry.width * entry.height),
    entry.colours,
    entry.transparent,
  );
}

/**
 * Convert palette indices to pixels, leaving the optional transparent index clear.
 */
export function bitmapOf(
  width: number,
  height: number,
  numbers: Uint8Array,
  colours: readonly number[],
  transparent?: number,
): Picture {
  const table = colours.map(colourOf);
  const pixels = new Uint32Array(numbers.length);

  for (const [at, number] of numbers.entries()) {
    pixels[at] = number === transparent ? SCREEN_COLOURS.Transparent : requiredAt(table, number);
  }

  return { width, height, pixels };
}

/** The pictures a family brings, by image name (`badstr:pictures:<name>`, built from its folder). */
export function pictureRecord(module: BuiltFamilyPictures): Readonly<Record<string, Picture>> {
  return Object.fromEntries(
    Object.entries(module.pictures).map(([name, entry]) => [name, pictureOf(module, entry)]),
  );
}

/** The game's own pictures, as the build decoded them. */
function artworkOf(module: BuiltArtwork): GameArtwork {
  return {
    glyphs: module.glyphs.map((entry) => pictureOf(module, entry)),
    splash: pictureOf(module, module.splash),
    title: pictureOf(module, module.title),
    sprites: new Map(
      Object.entries(module.sprites).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
    hud: new Map(
      Object.entries(module.hud).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
  };
}

/** The pictures the build bundles into the page. */
export const BUNDLED_ARTWORK: GameArtwork = artworkOf(built);
