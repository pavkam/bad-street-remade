import { TileGrid } from '../rendering/video-format.js';
import { characterTile, fontTiles, GlyphTile, numberTiles } from './font.js';
import { screenText } from './screen-text.js';
import { placesOf, type Score } from '../session/score-value.js';
import {
  hudInk,
  hudLayout,
  PANEL_ROWS,
  playerPanel,
  STAGE_NUMBER_CELLS,
  UNASSIGNED_INDICATOR,
} from './hud-layout.js';
import { gaugeSegments, type SegmentState } from './hud-shown.js';
import { HudPicture, type HudPictureName } from './hud-pictures.js';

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

/** One piece of a bar: the picture the panel copies into a glyph cell, and what the cell holds on the plane. */
export interface HudBar {
  readonly picture: HudPictureName;
  readonly place: TextPlace;
  /** The glyph and ink the cell holds as a cell of the tile plane (the repaint box compares these). */
  readonly glyph: number;
  readonly ink: number;
}

/** The pieces of a lives bar: one life each, then the end cap (none for no lives). */
function livesBars(rightCell: number, lives: number): HudBar[] {
  const lifeAt = (cell: number): HudBar => ({
    picture: HudPicture.life,
    place: placeOf(cell),
    glyph: GlyphTile.lifeSegment,
    ink: hudInk.filled,
  });

  if (lives <= 0) {
    return [];
  }

  return [
    ...Array.from({ length: lives }, (_, life) => lifeAt(rightCell - lives + life)),
    {
      picture: HudPicture.livesEnd,
      place: placeOf(rightCell),
      glyph: GlyphTile.livesEnd,
      ink: hudInk.filled,
    },
  ];
}

/** The pieces of a gauge: its segments that show, then its end cap when it is framed. */
function gaugeBars(first: number, segments: readonly SegmentState[], framed: boolean): HudBar[] {
  const bars: HudBar[] = [];

  for (const [index, state] of segments.entries()) {
    if (state !== 'empty') {
      bars.push({
        picture: state === 'filled' ? HudPicture.staminaFilled : HudPicture.staminaDepleted,
        place: placeOf(first + index),
        glyph: GlyphTile.staminaSegment,
        ink: state === 'filled' ? hudInk.filled : hudInk.depleted,
      });
    }
  }

  if (framed) {
    bars.push({
      picture: HudPicture.staminaEnd,
      place: placeOf(first + segments.length),
      glyph: GlyphTile.staminaEnd,
      ink: hudInk.filled,
    });
  }

  return bars;
}

/**
 * What the status panel shows of its bars, as pictures to copy: the two lives bars and the two
 * gauges (the opponent's as the picture shows it, one update behind the game while the repaint box
 * has not covered it, see `opponentSegments`).
 */
export function hudBars(
  shown: HudShown,
  opponentSegments = shown.opponentShown,
): readonly HudBar[] {
  return [
    ...[hudLayout.playerOne, hudLayout.playerTwo].flatMap((panel, index) => {
      const lives = shown.lives[index];

      return lives === undefined ? [] : livesBars(panel.livesRight, lives);
    }),
    ...gaugeBars(
      hudLayout.stamina.player,
      gaugeSegments(shown.playerGauge),
      shown.playerGauge.framed,
    ),
    ...gaugeBars(hudLayout.stamina.opponent, opponentSegments, shown.opponentGauge.framed),
  ];
}

/**
 * What the status panel shows, as lines of text: a pure function of the record. Painting these
 * (with the text writer) is all the panel's picture is; the cells of the tile planes it still
 * writes are not read for it. A cell no line covers shows the panel's background.
 */
export function hudLines(shown: HudShown): readonly HudLine[] {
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

    if (score !== undefined) {
      lines.push({ tiles: scoreTiles(score), place: placeOf(panel.score), ink: hudInk.blank });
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

/** The glyph cells the panel's values occupy: the rows down to the unassigned indicator's, and the row its label runs on into. */
const CELL_COUNT = (UNASSIGNED_INDICATOR.row + 2) * TileGrid.Columns;

/** The glyph and the ink of each of those cells as the values put them; what a cell shows, not what it once held. */
export interface HudCells {
  readonly glyphs: number[];
  readonly inks: number[];
}

/**
 * Only the gauge's repaint box needs these cells (rule picture-holds-cells, `RepaintBox`): HudView
 * compares them before and after a change to find the rectangles it asks to repaint. The picture is
 * painted from `hudLines`, not from them; they go with that rule.
 *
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

  for (const { tiles, place, ink } of [...hudLines(shown), ...extra]) {
    for (const [index, tile] of tiles.entries()) {
      const cell = place.row * TileGrid.Columns + place.column + index;

      glyphs[cell] = tile;
      inks[cell] = ink;
    }
  }

  for (const { place, glyph, ink } of hudBars(shown, gaugeSegments(shown.opponentGauge))) {
    const cell = place.row * TileGrid.Columns + place.column;

    glyphs[cell] = glyph;
    inks[cell] = ink;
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
          : segment < gauge.filled
            ? hudInk.filled
            : hudInk.depleted;
    }
  }

  return { glyphs, inks };
}
