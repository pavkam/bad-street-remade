import { fontGlyphs } from './screen-text.js';
import { TileGrid } from '../game/rendering/video-format.js';

/** Named immutable rules used directly by their subsystem. */
export const HUD_PLAYER_DESTINATIONS = [195, 3, 32, 3] as const;
export const SCORE_DESTINATIONS = [195, 41, 70, 179] as const;
export const OPPONENT_DESTINATIONS = [195, 87, 116, 176] as const;
export const STAGE_PANEL_DESTINATIONS = [195, 49, 78, 49] as const;
export const HUD_TILE_TEMPLATE = ['              TIME', '            PLAYER', ''].flatMap((row) =>
  fontGlyphs(row.padEnd(TileGrid.Columns, ' ')),
);
