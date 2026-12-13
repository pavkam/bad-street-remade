import type { ResourceId } from '../game/game-rules.js';
import type { IndexedBitmap } from '../resources.js';

/** Sprites, city tiles and glyphs are independent images. Opening screens retain a raster adapter. */
export interface GameArtwork {
  tiles: readonly IndexedBitmap[];
  splash: Uint8Array;
  introTiles: Uint8Array;
  sprites: readonly IndexedBitmap[];
}
export interface ArtworkResource {
  readonly key: Exclude<keyof GameArtwork, 'sprites'>;
  readonly originalName: string;
}
/** Names and destinations describe the remaining raster encoding boundary; source artwork is bundled BMPs and typed metadata. */
export const ARTWORK_RESOURCES = {
  '1': { key: 'tiles', originalName: 'BRCHR.BIN' },
  '3': { key: 'splash', originalName: 'MINDSCAP.PIC' },
  '4': { key: 'introTiles', originalName: 'TITLE.PIC' },
} as const satisfies Record<ResourceId, ArtworkResource>;
export const RESOURCE_ERROR_MESSAGE = '?Cannot find file ';
