import type { Picture } from '../rendering/index.js';
import artwork from './compiled-artwork.js';

/** Shared interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  splash: Picture;
  title: Picture;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Picture>;
  /** The status panel's bar pieces, by name (`HudPictureName`). */
  hud: ReadonlyMap<string, Picture>;
  /** Street pictures drawn in place of the streets' own, by the street picture's name; a game without them draws the streets'. */
  panoramas?: ReadonlyMap<string, Picture>;
}

export const BUNDLED_ARTWORK: GameArtwork = artwork;
