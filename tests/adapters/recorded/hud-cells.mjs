// What the recordings' planes held for the status panel, as one glyph and one ink per cell, made
// from the panel's values (HudShown): the lines of text the panel shows written in order, then its
// bars, then what stands on the unassigned indicator for a player who has no panel. The game paints
// the panel from the values directly; this is the planes' view of them, for the pins made on planes.
import { TileGrid } from '../../../dist/game/rendering/video-format.js';
import { characterTile, fontTiles, GlyphTile, numberText } from '../../../dist/game/ui/font.js';
import { placesOf } from '../../../dist/game/session/score-value.js';
import {
  hudLayout,
  PANEL_NAMES,
  PANEL_ROWS,
  panelNameOf,
  PANELS,
  STAGE_NUMBER_CELLS,
} from '../../../dist/game/ui/hud-layout.js';
import { gaugeSegments } from '../../../dist/game/ui/hud-shown.js';

/** The ink numbers of the planes' cells: the text's, the plain one and the bars'; the clock's dark one is the scene's background. */
const hudInk = { blank: 1, text: 7, depleted: 10, filled: 13 };
const SCENE_BACKGROUND = 6;
const CELL_COUNT = (hudLayout.unassignedIndicator.row + 2) * TileGrid.Columns;

/** The index of a glyph cell in the planes, row by row. */
export const cellOf = ({ column, row }) => row * TileGrid.Columns + column;
/** The cells of the status panel's rows. */
export const PANEL_CELLS = PANEL_ROWS * TileGrid.Columns;
const numberTiles = (value, cells) => fontTiles(numberText(value, cells));
const blanks = (count) => Array.from({ length: count }, () => GlyphTile.blank);

function scoreTiles(score) {
  let significant = false;
  const places = placesOf(score);

  return places.map((digit, cursor) => {
    significant ||= digit !== 0;

    return significant || cursor === places.length - 1
      ? GlyphTile.digitZero + digit
      : GlyphTile.blank;
  });
}

const turnLabelTiles = (player) => [
  GlyphTile.digitZero + player,
  ...fontTiles('UP  S'),
  GlyphTile.scoreLabelEnd,
];

/** The cells of the lines of text the panel shows, in the order they are written. */
function lines(shown) {
  const result = [];
  const line = (cell, tiles, ink) => result.push({ cell, tiles, ink });

  for (let row = 0; row < PANEL_ROWS; row++) {
    line(row * TileGrid.Columns, blanks(TileGrid.Columns), hudInk.blank);
  }

  if (shown.labelsBuilt) {
    for (const label of hudLayout.labels) {
      line(cellOf(label.at), fontTiles(label.text), hudInk.text);
    }
  }

  for (const [index, name] of PANEL_NAMES.entries()) {
    if (shown.panels[name].turnLabel) {
      line(cellOf(PANELS[name].turn), turnLabelTiles(index + 1), hudInk.text);
    }
  }

  const stagePanel = shown.stageNumber && panelNameOf(shown.stageNumber.player);

  if (shown.stageNumber && stagePanel) {
    line(
      cellOf(PANELS[stagePanel].stageOnes) - (STAGE_NUMBER_CELLS - 1),
      numberTiles(shown.stageNumber.number, STAGE_NUMBER_CELLS),
      hudInk.blank,
    );
  }

  for (const name of PANEL_NAMES) {
    const { score } = shown.panels[name];

    if (score !== undefined) {
      line(cellOf(PANELS[name].score), scoreTiles(score), hudInk.blank);
    }
  }

  if (shown.leaderName !== undefined) {
    line(
      cellOf(PANELS.second.turn),
      [
        ...[0, 1, 2].map((index) => characterTile(shown.leaderName.charAt(index) || ' ')),
        ...fontTiles('    '),
      ],
      hudInk.text,
    );
  }

  if (shown.opponentLabelShown) {
    line(cellOf(hudLayout.opponentLabel), fontTiles('ENEMY'), hudInk.text);
  }

  const clock = shown.clockReading();

  line(
    cellOf(hudLayout.timer.at),
    clock.seconds === undefined
      ? blanks(hudLayout.timer.digits)
      : numberTiles(clock.seconds, hudLayout.timer.digits),
    clock.dark ? SCENE_BACKGROUND : hudInk.blank,
  );

  return result;
}

/** The cells of the bars: one cell each, the glyph and ink the plane held (the gauges as the game drew them). */
function bars(shown) {
  const result = [];
  const bar = (cell, glyph, ink) => result.push({ cell, glyph, ink });

  for (const name of PANEL_NAMES) {
    const { lives } = shown.panels[name];

    if (lives !== undefined && lives > 0) {
      for (let life = 0; life < lives; life++) {
        bar(cellOf(PANELS[name].livesRight) - lives + life, GlyphTile.lifeSegment, hudInk.filled);
      }

      bar(cellOf(PANELS[name].livesRight), GlyphTile.livesEnd, hudInk.filled);
    }
  }

  for (const [first, gauge] of [
    [cellOf(hudLayout.stamina.player), shown.playerGauge],
    [cellOf(hudLayout.stamina.opponent), shown.opponentGauge],
  ]) {
    for (const [index, state] of gaugeSegments(gauge).entries()) {
      if (state !== 'empty') {
        bar(
          first + index,
          GlyphTile.staminaSegment,
          state === 'filled' ? hudInk.filled : hudInk.depleted,
        );
      }
    }

    if (gauge.framed) {
      bar(first + hudLayout.stamina.segments, GlyphTile.staminaEnd, hudInk.filled);
    }
  }

  return result;
}

/** The glyph and the ink of each of the cells down to the unassigned indicator's rows, as the values put them. */
export function hudCells(shown) {
  const glyphs = blanks(CELL_COUNT);
  const inks = Array.from({ length: CELL_COUNT }, () => hudInk.blank);
  const unassigned = cellOf(hudLayout.unassignedIndicator);
  const extra = [];

  if (shown.unassignedTurn) {
    extra.push({ cell: unassigned, tiles: turnLabelTiles(0), ink: hudInk.text });
  }

  if (shown.stageNumber && panelNameOf(shown.stageNumber.player) === undefined) {
    extra.push({
      cell: unassigned - (STAGE_NUMBER_CELLS - 1),
      tiles: numberTiles(shown.stageNumber.number, STAGE_NUMBER_CELLS),
      ink: hudInk.blank,
    });
  }

  for (const { cell, tiles, ink } of [...lines(shown), ...extra]) {
    for (const [index, tile] of tiles.entries()) {
      glyphs[cell + index] = tile;
      inks[cell + index] = ink;
    }
  }

  for (const { cell, glyph, ink } of bars(shown)) {
    glyphs[cell] = glyph;
    inks[cell] = ink;
  }

  // A gauge's segments keep their ink when the frame is cleared.
  for (const [first, gauge] of [
    [cellOf(hudLayout.stamina.player), shown.playerGauge],
    [cellOf(hudLayout.stamina.opponent), shown.opponentGauge],
  ]) {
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
