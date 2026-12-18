import built from 'badstr:artwork';
import type { Picture, Size } from '../rendering/index.js';
import { pictureOf } from './pictures.js';

/** The colours the game paints itself, as 0xRRGGBB. Pictures bring their own. */
export const SCREEN_COLOURS = {
  /** Blue, behind the status panel, the text and every screen without a street. */
  ground: 0x0000aa,
  /** Yellow, the words on the panel and the screens. */
  text: 0xffff55,
  /** White, the panel's figures and the menu's title. */
  highlight: 0xffffff,
} as const;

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
  /** The number that is a hole, if it has holes. */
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
