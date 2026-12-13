const TILE_SIDE = 8;
const TILE_LAYER_CELLS = 1024;
const INTRO_CELL_COUNT = 1000;
const INTRO_PATTERN_BYTES = INTRO_CELL_COUNT * TILE_SIDE;
const INTRO_PRIMARY_OFFSET = INTRO_PATTERN_BYTES;
const INTRO_COLOR_OFFSET = INTRO_PRIMARY_OFFSET + INTRO_CELL_COUNT;
const INTRO_BACKGROUND_OFFSET = INTRO_COLOR_OFFSET + INTRO_CELL_COUNT;
const SPLASH_BYTES = 16384;
const CITY_PATTERN_COUNT = 256;
const EDGE_MASK_TILE = CITY_PATTERN_COUNT - 1;
const EDGE_MASK_CELL = 1016;
const TILE_PAIR_COLORS = 4;

import type { ResourceId } from '../game/game-rules.js';
import { requiredAt } from '../game/encoding.js';
import {
  ARTWORK_RESOURCES,
  type GameArtwork,
  RESOURCE_ERROR_MESSAGE,
} from './resource-artwork.js';
import type { IndexedBitmap } from '../../resources.js';
import type { GameComponents } from '../components.js';

export type PatternBank = 'intro' | 'city' | 'glyphs';
export type ResourceRead =
  { loaded: true; name: string; bytes: number } | { loaded: false; name: string; bytes: 0 };
export interface ResourceErrors {
  show(message: string): void;
  waitForKey(): Promise<void>;
}
/** Owns image references and tile layers; no executable image or memory-address facade. */
export class GameResources {
  tileImages: readonly IndexedBitmap[] = [];
  primaryTiles = new Uint8Array(TILE_LAYER_CELLS);
  overlayTiles = new Uint8Array(TILE_LAYER_CELLS);
  introPatterns = new Uint8Array(INTRO_PATTERN_BYTES);
  introCells = new Uint8Array(INTRO_CELL_COUNT);
  introColors = new Uint8Array(INTRO_CELL_COUNT);
  introBackground = 0;
  splash: Uint8Array = new Uint8Array(SPLASH_BYTES);
  constructor(readonly game: GameComponents) {}
  readTilePattern(offset: number, bank: PatternBank): number {
    if (bank === 'intro') {
      return this.introPatterns[offset] ?? 0;
    }

    const tile = Math.floor(offset / TILE_SIDE) + (bank === 'glyphs' ? CITY_PATTERN_COUNT : 0);

    // Tile 255 is the renderer's shared edge-mask cell, not a font glyph.
    if (bank === 'glyphs' && tile === CITY_PATTERN_COUNT + EDGE_MASK_TILE) {
      return requiredAt(this.primaryTiles, EDGE_MASK_CELL + (offset % TILE_SIDE));
    }

    const image = requiredAt(this.tileImages, tile);
    const row = offset % TILE_SIDE;
    let packed = 0;
    const stride = image.palette.length === 2 ? 1 : 2;
    const colors = image.palette.length === 2 ? 2 : TILE_PAIR_COLORS;

    for (let x = 0; x < TILE_SIDE; x += stride) {
      packed = packed * colors + requiredAt(image.pixels, row * TILE_SIDE + x);
    }

    return packed;
  }

  buildResourceFilename(index: ResourceId): string {
    return ARTWORK_RESOURCES[index].originalName;
  }

  async loadResourceByIndex(
    assets: Partial<GameArtwork>,
    index: ResourceId,
    errors: ResourceErrors,
  ): Promise<ResourceRead> {
    const resource = ARTWORK_RESOURCES[index];
    const name = resource.originalName;
    const value = assets[resource.key];

    if (value) {
      switch (resource.key) {
        case 'tiles':
          this.tileImages = assets.tiles ?? [];
          break;
        case 'splash':
          this.splash = assets.splash ?? new Uint8Array();
          break;
        case 'introTiles': {
          const intro = assets.introTiles ?? new Uint8Array();

          this.introPatterns.set(intro.subarray(0, INTRO_PATTERN_BYTES));
          this.introCells.set(intro.subarray(INTRO_PRIMARY_OFFSET, INTRO_COLOR_OFFSET));
          this.introColors.set(intro.subarray(INTRO_COLOR_OFFSET, INTRO_BACKGROUND_OFFSET));
          this.introBackground = intro[INTRO_BACKGROUND_OFFSET] ?? 0;
          break;
        }
      }

      return {
        loaded: true,
        name,
        bytes: resource.key === 'tiles' ? value.length * TILE_SIDE : value.length,
      };
    }

    errors.show(`${RESOURCE_ERROR_MESSAGE}${name}\0`);
    await errors.waitForKey();

    return { loaded: false, name, bytes: 0 };
  }
}
