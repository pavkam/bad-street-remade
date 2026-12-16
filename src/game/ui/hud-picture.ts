import { TileGrid } from '../rendering/video-format.js';
import { characterTile, fontTiles, GlyphTile, numberTiles } from './font.js';
import { GameParameters } from '../parameters.js';
import { screenText } from './screen-text.js';
import { placesOf, type Score } from '../session/score-value.js';
import { hudInk, hudLayout, PANEL_ROWS, playerPanel, STAGE_NUMBER_CELLS } from './hud-layout.js';
import { gaugeSegments, type SegmentState } from './hud-shown.js';

import type { TextPlace } from '../rendering/text-writer.js';
import type { HudShown } from './hud-shown.js';

/** A run of the panel's text: glyph tiles from a place, in one ink (a `hudInk` value). */
export interface HudLine {
  readonly tiles: readonly number[];
  readonly place: TextPlace;
  readonly ink: number;
}

/** The tiles of a score: its digits, the leading zeros blank and the last place always shown. */
export function scoreTiles(score: Score): number[] {
  let significant = false;

  const places = placesOf(score);

  return places.map((digit, cursor) => {
    significant ||= digit !== 0;

    return significant || cursor === places.length - 1
      ? GlyphTile.digitZero + digit
      : GlyphTile.blank;
  });
}

/** The place of a glyph cell given by its index in the tile plane. */
function placeOf(cell: number): TextPlace {
  return { column: cell % TileGrid.Columns, row: Math.floor(cell / TileGrid.Columns) };
}

/** The turn label of a player: "1UP  S" and the end of the score label. */
function turnLabelTiles(player: number): number[] {
  return [GlyphTile.digitZero + player, ...fontTiles('UP  S'), GlyphTile.scoreLabelEnd];
}

/** The leader's initials stand here, on the first row of the second panel's side. */
const LEADER_CELL = screenText.leader[0].row * TileGrid.Columns + screenText.leader[0].column;

/** A lives bar: the blank run to its left, one segment per life and the end cap (none for no lives). */
function livesLine(rightCell: number, lives: number): HudLine {
  const hasLives = lives > 0;
  const leftCell = rightCell - GameParameters.player.maxLives - Number(hasLives);
  const tiles = [
    ...Array.from({ length: rightCell - lives - leftCell }, () => GlyphTile.blank),
    ...Array.from({ length: lives }, () => GlyphTile.lifeSegment),
    hasLives ? GlyphTile.livesEnd : GlyphTile.blank,
  ];

  return { tiles, place: placeOf(leftCell), ink: hudInk.filled };
}

/** A gauge's cells, one line each: its segments, then its end cap when it is framed. */
function gaugeLines(first: number, segments: readonly SegmentState[], framed: boolean): HudLine[] {
  const cells = [...segments.map(segmentCell), framed ? CAP : BLANK_CELL];

  return cells.map(({ glyph, ink }, index) => ({
    tiles: [glyph],
    place: placeOf(first + index),
    ink,
  }));
}

const BLANK_CELL = { glyph: GlyphTile.blank, ink: hudInk.blank };
const CAP = { glyph: GlyphTile.staminaEnd, ink: hudInk.filled };

/** The glyph and ink a gauge segment shows in. */
function segmentCell(state: SegmentState): { glyph: number; ink: number } {
  if (state === 'empty') {
    return BLANK_CELL;
  }

  return {
    glyph: GlyphTile.staminaSegment,
    ink: state === 'filled' ? hudInk.filled : hudInk.depleted,
  };
}

/**
 * What the status panel shows, as lines of text: a pure function of the record. Painting these
 * (with the text writer) is all the panel's picture is; the cells of the tile planes it still
 * writes are not read for it. A cell no line covers shows the panel's background.
 */
export function hudLines(
  shown: HudShown,
  opponentSegments = shown.opponentShown,
): readonly HudLine[] {
  const lines: HudLine[] = [];

  // The panel's rows start blank: a cell no line covers shows the background.
  for (let row = 0; row < PANEL_ROWS; row++) {
    lines.push({
      tiles: Array.from({ length: TileGrid.Columns }, () => GlyphTile.blank),
      place: { column: 0, row },
      ink: hudInk.blank,
    });
  }

  if (shown.labelsBuilt) {
    for (const label of hudLayout.labels) {
      lines.push({ tiles: label.glyphs, place: placeOf(label.at), ink: hudInk.text });
    }
  }

  for (const [index, panel] of [hudLayout.playerOne, hudLayout.playerTwo].entries()) {
    if (shown.turnLabels[index]) {
      lines.push({
        tiles: turnLabelTiles(index + 1),
        place: placeOf(panel.turn),
        ink: hudInk.text,
      });
    }
  }

  const stagePanel =
    shown.stageNumber === undefined ? undefined : playerPanel(shown.stageNumber.player);

  if (shown.stageNumber !== undefined && stagePanel !== undefined) {
    lines.push({
      tiles: numberTiles(shown.stageNumber.number, STAGE_NUMBER_CELLS),
      place: placeOf(stagePanel.stageOnes - (STAGE_NUMBER_CELLS - 1)),
      ink: hudInk.blank,
    });
  }

  for (const [index, panel] of [hudLayout.playerOne, hudLayout.playerTwo].entries()) {
    const score = shown.scores[index];
    const lives = shown.lives[index];

    if (score !== undefined) {
      lines.push({ tiles: scoreTiles(score), place: placeOf(panel.score), ink: hudInk.blank });
    }

    if (lives !== undefined) {
      lines.push(livesLine(panel.livesRight, lives));
    }
  }

  if (shown.leaderName !== undefined) {
    lines.push({
      tiles: [
        ...[0, 1, 2].map((index) => characterTile(shown.leaderName?.charAt(index) ?? ' ')),
        ...fontTiles('    '),
      ],
      place: placeOf(LEADER_CELL),
      ink: hudInk.text,
    });
  }

  lines.push(
    ...gaugeLines(
      hudLayout.stamina.player,
      gaugeSegments(shown.playerGauge),
      shown.playerGauge.framed,
    ),
    ...gaugeLines(hudLayout.stamina.opponent, opponentSegments, shown.opponentGauge.framed),
  );

  if (shown.opponentLabelShown) {
    lines.push({
      tiles: fontTiles('ENEMY'),
      place: placeOf(hudLayout.opponentLabel),
      ink: hudInk.text,
    });
  }

  const clock = shown.clockReading();

  lines.push({
    tiles:
      clock.seconds === undefined
        ? Array.from({ length: hudLayout.timer.digits }, () => GlyphTile.blank)
        : numberTiles(clock.seconds, hudLayout.timer.digits),
    place: placeOf(hudLayout.timer.at),
    ink: clock.ink,
  });

  return lines;
}

/** The glyph cells the panel's values occupy: the panel's rows and the two rows below it, where the unassigned indicator stands. */
const CELL_COUNT = (PANEL_ROWS + 3) * TileGrid.Columns;

/** The glyph and the ink of each of those cells as the values put them; what a cell shows, not what it once held. */
export interface HudCells {
  readonly glyphs: number[];
  readonly inks: number[];
}

/**
 * The cells of the values: the lines of the panel written in order, then what stands on the unassigned
 * indicator (the stage number, the turn label) for a player who has no panel. Comparing the cells
 * before and after a change says which cells it changed, which is what asks for a repaint.
 */
export function hudCells(shown: HudShown): HudCells {
  const glyphs: number[] = Array.from({ length: CELL_COUNT }, () => GlyphTile.blank);
  const inks: number[] = Array.from({ length: CELL_COUNT }, () => hudInk.blank);
  const unassigned = hudLayout.unassignedIndicator;
  const extra: HudLine[] = [];

  if (shown.unassignedTurn) {
    extra.push({ tiles: turnLabelTiles(0), place: placeOf(unassigned), ink: hudInk.text });
  }

  if (shown.stageNumber !== undefined && playerPanel(shown.stageNumber.player) === undefined) {
    extra.push({
      tiles: numberTiles(shown.stageNumber.number, STAGE_NUMBER_CELLS),
      place: placeOf(unassigned - (STAGE_NUMBER_CELLS - 1)),
      ink: hudInk.blank,
    });
  }

  for (const { tiles, place, ink } of [
    ...hudLines(shown, gaugeSegments(shown.opponentGauge)),
    ...extra,
  ]) {
    for (const [index, tile] of tiles.entries()) {
      const cell = place.row * TileGrid.Columns + place.column + index;

      glyphs[cell] = tile;
      inks[cell] = ink;
    }
  }

  // A gauge's segments keep their ink when the frame is cleared.
  for (const [first, gauge] of [
    [hudLayout.stamina.player, shown.playerGauge],
    [hudLayout.stamina.opponent, shown.opponentGauge],
  ] as const) {
    for (let segment = 0; segment < hudLayout.stamina.segments; segment++) {
      inks[first + segment] =
        gauge.filled === undefined
          ? hudInk.blank
          : segmentCell(segment < gauge.filled ? 'filled' : 'depleted').ink;
    }
  }

  return { glyphs, inks };
}
