// The game's pictures: what a game draws from, and the ones the build bundles into the page.
import built from 'badstr:artwork';
import { type Bitmap, type BuiltPictures, type PictureEntry, pictureOf } from './drawing.js';
import { Panorama, type Panoramas } from './panorama.js';

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly Bitmap[];
  splash: Bitmap;
  title: Bitmap;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Bitmap>;
  /** The status panel's bar pieces, by name (`HudPicture`). */
  hud: ReadonlyMap<string, Bitmap>;
  /** Every street picture, by its name (`assets/graphics/panoramas`). */
  panoramas: Panoramas;
}

/** The pictures of the build's artwork module: the shipped game (tools/build/shipped-artwork.mjs). */
export interface BuiltArtwork extends BuiltPictures {
  readonly glyphs: readonly PictureEntry[];
  readonly sprites: Readonly<Record<string, PictureEntry>>;
  readonly hud: Readonly<Record<string, PictureEntry>>;
  readonly panoramas: Readonly<Record<string, PictureEntry>>;
  readonly splash: PictureEntry;
  readonly title: PictureEntry;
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
    panoramas: new Map(
      Object.entries(module.panoramas).map(([name, entry]) => {
        const { width, height, pixels } = pictureOf(module, entry);

        return [name, new Panorama(width, height, pixels)];
      }),
    ),
  };
}

export const BUNDLED_ARTWORK: GameArtwork = artworkOf(built);
