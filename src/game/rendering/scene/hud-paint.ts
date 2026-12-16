import { LOW_NIBBLE_MASK } from '../../encoding.js';
import { characterTile, fontTiles, GlyphTile, numberTiles } from '../../ui/font.js';
import {
  hudInk,
  hudLayout,
  PANEL_NAMES,
  PANEL_ROWS,
  panelNameOf,
  PANELS,
  STAGE_NUMBER_CELLS,
} from '../../ui/hud-layout.js';
import { gaugeSegments, type SegmentState } from '../../ui/hud-shown.js';
import { placesOf, type Score } from '../../session/score-value.js';
import { Picture, TileGrid } from '../video-format.js';
import { writeText } from '../text-writer.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';

import type { GaugeValue } from '../../ui/hud-shown.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import type { SceneRenderer } from './renderer.js';

/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game like
 * the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap of the
 * lives bar. Each is one glyph cell in the scene's own colours.
 */
export const hudPictureNames = [
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

type HudPictureName = (typeof hudPictureNames)[number];

/** The key a panel picture has among the pictures a frame is composed with. */
export function hudPictureKey(name: string): string {
  return `hud/${name}`;
}

/** Copy a whole picture into another at `at` (its upper left), every pixel as it is. */
function copyPicture(
  target: IndexedBitmap,
  source: IndexedBitmap,
  at: { readonly left: number; readonly top: number },
): void {
  if (at.left + source.width > target.width || at.top + source.height > target.height) {
    throw new RangeError('The picture does not fit where it is copied');
  }

  for (let y = 0; y < source.height; y++) {
    target.pixels.set(
      source.pixels.subarray(y * source.width, (y + 1) * source.width),
      (at.top + y) * target.width + at.left,
    );
  }
}

/** The tiles of a score: its digits, the leading zeros blank and the last place always shown. */
function scoreTiles(score: Score): number[] {
  let significant = false;

  const places = placesOf(score);

  return places.map((digit, cursor) => {
    significant ||= digit !== 0;

    return significant || cursor === places.length - 1
      ? GlyphTile.digitZero + digit
      : GlyphTile.blank;
  });
}

/**
 * Paint the status panel into the picture, over the scene's background, from its values (`HudShown`):
 * one statement per value, and what is undefined is not painted. Text is written glyph by glyph and
 * bars are copied as pictures. Later statements cover earlier ones where they share cells.
 */
export function paintHud(
  renderer: SceneRenderer,
  pictures: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
): void {
  // Before the artwork is loaded there is no font and the panel has nothing to show.
  if (renderer.glyphs.length === 0) {
    return;
  }

  const picture = { width: Picture.Width, height: Picture.Height, pixels: buffers.video };
  const { hudShown: shown } = renderer;
  const place = (cell: number): { column: number; row: number } => ({
    column: cell % TileGrid.Columns,
    row: Math.floor(cell / TileGrid.Columns),
  });
  const text = (cell: number, tiles: readonly number[], ink: number): void => {
    writeText(picture, renderer.glyphs, tiles, place(cell), {
      foreground: ink & LOW_NIBBLE_MASK,
      background: SCENE_BACKGROUND_COLOR,
    });
  };

  const bar = (cell: number, name: HudPictureName): void => {
    const bitmap = pictures.get(hudPictureKey(name));

    if (bitmap === undefined) {
      throw new RangeError(`The panel has no picture ${name}`);
    }

    copyPicture(picture, bitmap, {
      left: place(cell).column * bitmap.width,
      top: place(cell).row * bitmap.height,
    });
  };

  const gauge = (first: number, value: GaugeValue, segments: readonly SegmentState[]): void => {
    for (const [index, state] of segments.entries()) {
      if (state !== 'empty') {
        bar(first + index, state === 'filled' ? 'stamina-filled' : 'stamina-depleted');
      }
    }

    if (value.framed) {
      bar(first + segments.length, 'stamina-end');
    }
  };

  // The panel's rows start blank: a cell nothing covers shows the background.
  for (let row = 0; row < PANEL_ROWS; row++) {
    text(
      row * TileGrid.Columns,
      Array.from({ length: TileGrid.Columns }, () => GlyphTile.blank),
      hudInk.blank,
    );
  }

  if (shown.labelsBuilt) {
    for (const label of hudLayout.labels) {
      text(label.at, label.glyphs, hudInk.text);
    }
  }

  for (const [index, name] of PANEL_NAMES.entries()) {
    if (shown.panels[name].turnLabel) {
      text(
        PANELS[name].turn,
        [GlyphTile.digitZero + index + 1, ...fontTiles('UP  S'), GlyphTile.scoreLabelEnd],
        hudInk.text,
      );
    }
  }

  const stagePanel = shown.stageNumber && panelNameOf(shown.stageNumber.player);

  if (shown.stageNumber && stagePanel) {
    text(
      PANELS[stagePanel].stageOnes - (STAGE_NUMBER_CELLS - 1),
      numberTiles(shown.stageNumber.number, STAGE_NUMBER_CELLS),
      hudInk.blank,
    );
  }

  for (const name of PANEL_NAMES) {
    const { score } = shown.panels[name];

    if (score !== undefined) {
      text(PANELS[name].score, scoreTiles(score), hudInk.blank);
    }
  }

  // The leader's initials stand on the second panel's turn cells and cover its label.
  if (shown.leaderName !== undefined) {
    const initials = Array.from({ length: 3 }, (_, index) =>
      characterTile(shown.leaderName?.charAt(index) ?? ' '),
    );

    text(PANELS.second.turn, [...initials, ...fontTiles('    ')], hudInk.text);
  }

  if (shown.opponentLabelShown) {
    text(hudLayout.opponentLabel, fontTiles('ENEMY'), hudInk.text);
  }

  const clock = shown.clockReading();

  text(
    hudLayout.timer.at,
    clock.seconds === undefined
      ? Array.from({ length: hudLayout.timer.digits }, () => GlyphTile.blank)
      : numberTiles(clock.seconds, hudLayout.timer.digits),
    clock.ink,
  );

  for (const name of PANEL_NAMES) {
    const { lives } = shown.panels[name];

    if (lives !== undefined && lives > 0) {
      for (let life = 0; life < lives; life++) {
        bar(PANELS[name].livesRight - lives + life, 'life');
      }

      bar(PANELS[name].livesRight, 'lives-end');
    }
  }

  gauge(hudLayout.stamina.player, shown.playerGauge, gaugeSegments(shown.playerGauge));
  gauge(hudLayout.stamina.opponent, shown.opponentGauge, shown.opponentShown);
}
