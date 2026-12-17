import built from 'badstr:artwork';
import type { BuiltArtwork, GameArtwork } from './index.js';
import { pictureOf } from './pictures.js';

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
