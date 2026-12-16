import { numberText, textWidth } from './font.js';
import { hudLayout, STAGE_NUMBER_CELLS } from './hud-layout.js';
import { MENU_OPTIONS_IN_ORDER, menuKey, type MenuOptionName } from './menu-options.js';
import { Ink, type SceneColor } from '../rendering/palette.js';
import { SCORE_PLACES } from '../session/score-value.js';
import { TileGrid } from '../rendering/video-format.js';

import type { InputDevice } from '../input/controls.js';

/** One run of text on the screen; `column` and `row` count glyph cells from the upper left. */
export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly text: string;
  /** The colour it is drawn in, where it is not the screen's usual one. */
  readonly colour?: SceneColor;
}

/** The only place that spells a position as a column and a row; every screen below states a rule or a named exception. */
function line(column: number, row: number, text: string, colour?: SceneColor): ScreenLine {
  return colour === undefined ? { column, row, text } : { column, row, text, colour };
}

/** The column that centres `cells` glyphs, rounding a half cell to the right. */
function centred(cells: number): number {
  return Math.ceil((TileGrid.Columns - cells) / 2);
}

// ---- The title menu ----------------------------------------------------------------------------

/** The menu's options are stacked, two rows apart, from row 10, numbered in `MENU_OPTIONS_IN_ORDER`. */
const MENU_OPTIONS = { firstRow: 10, rowStep: 2, keyColumn: 13, labelColumn: 17 } as const;

/** An option is its number ("1 ") and its label. */
function menuOption(name: MenuOptionName, label: string): ScreenLine[] {
  const row = MENU_OPTIONS.firstRow + MENU_OPTIONS_IN_ORDER.indexOf(name) * MENU_OPTIONS.rowStep;

  return [
    line(MENU_OPTIONS.keyColumn, row, `${menuKey(name)} `),
    line(MENU_OPTIONS.labelColumn, row, label),
  ];
}

/** Credits list each role, right-aligned to one column, beside its names, which share a second. */
const CREDITS = { firstRow: 19, roleEndColumn: 15, nameColumn: 17 } as const;

function credits(
  roles: readonly (readonly [role: string, names: readonly string[]])[],
): ScreenLine[] {
  let row: number = CREDITS.firstRow;

  return roles.flatMap(([role, names]) => {
    const block = [
      line(CREDITS.roleEndColumn - textWidth(role), row, role),
      ...names.map((name, index) => line(CREDITS.nameColumn, row + index, name)),
    ];

    row += names.length;

    return block;
  });
}

/** The footer fills the bottom rows, each centred. */
function footer(...texts: string[]): ScreenLine[] {
  const firstRow = TileGrid.Rows - texts.length;

  return texts.map((text, index) => line(centred(textWidth(text)), firstRow + index, text));
}

/** Where the menu's title starts: two cells left of centre, authored by column. */
const MENU_TITLE = { column: 8, row: 5 } as const;

/** What the menu shows as chosen: the street (counted from zero), the number of players and the controls. */
export interface MenuChoices {
  readonly street: number;
  readonly players: 1 | 2;
  readonly controls: InputDevice;
}

/**
 * The menu. "PLAYER" takes an S unless exactly one player is chosen, and the controls' trailing blanks
 * erase the longer word when the device changes. The menu numbers streets from one.
 */
export function menu({ street, players, controls }: MenuChoices): ScreenLine[] {
  return [
    // Exception: the title sits two cells left of centre, its two leading blanks erasing the cells
    // before the words, and is white where the rest is yellow.
    line(MENU_TITLE.column, MENU_TITLE.row, '  BAD STREET BRAWLER', Ink.white),
    ...menuOption('stage', `STAGE ${String(street + 1)}`),
    ...menuOption('players', `${String(players)} PLAYER${players === 1 ? ' ' : 'S'}`),
    ...menuOption('start', 'START'),
    ...credits([
      ['PROGRAM', ['ANDREW DAVIE', 'DAVID PENTECOST']],
      ['ART', ['RUSSEL COMTE']],
    ]),
    ...footer('COPYRIGHT ©1987 BEAM SOFTWARE', 'ALL RIGHTS RESERVED'),
    ...menuOption('controls', controls === 'keyboard' ? 'KEYBOARD   ' : 'JOYSTICK'),
  ];
}

// ---- The stage banners -------------------------------------------------------------------------

/** Where the stage banners start, in glyph cells (authored by column, not centred). */
const STAGE_BANNER = {
  complete: { column: 12, row: 10 },
  timeBonus: { column: 9, row: 12 },
  start: { column: 15, row: 10 },
} as const;

/** Exceptions: the stage banners were authored by column, not centred. */
export const stageComplete = [
  line(STAGE_BANNER.complete.column, STAGE_BANNER.complete.row, 'STAGE COMPLETE'),
];

/** The time bonus line and, beside it, the seconds left (the clock's digits as text). */
export function timeBonus(clock: string): ScreenLine[] {
  return [
    line(hudLayout.timeBonusDigits.at.column, hudLayout.timeBonusDigits.at.row, clock),
    line(STAGE_BANNER.timeBonus.column, STAGE_BANNER.timeBonus.row, 'TIME BONUS 10 ×'),
  ];
}

/** The banner that opens a stage; its number is two cells, a zero tens digit blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [
    line(
      STAGE_BANNER.start.column,
      STAGE_BANNER.start.row,
      `STAGE ${numberText(stage, STAGE_NUMBER_CELLS)}`,
    ),
  ];
}

// ---- The high-score screen ---------------------------------------------------------------------

/** The ten ranked rows start at row 10; rank, name and points each have a column. */
export const highScoreTable = {
  firstRow: 10,
  ranks: 10,
  rankColumn: 7,
  nameColumn: 16,
  pointsColumn: 22,
} as const;

/** The high-score title sits this many rows above the table. */
const TITLE_ROWS_ABOVE_TABLE = 3;

/**
 * The title sits three rows above the table, centred (rounding a half cell left); the column heads
 * start at the name column on the row above the table.
 */
export const highScoreHeadings = [
  line(
    Math.floor((TileGrid.Columns - textWidth('THE TOP TEN')) / 2),
    highScoreTable.firstRow - TITLE_ROWS_ABOVE_TABLE,
    'THE TOP TEN',
  ),
  line(highScoreTable.nameColumn, highScoreTable.firstRow - 1, 'NAME   SCORE'),
];

/** A row of the table: a rank and a score are right-aligned in the places of a score. */
interface TableRow {
  readonly name: string;
  readonly score: number;
}

/** Where the name being typed has its cursor: the rank of its row, the cell, and whether the underscore shows. */
interface NameCursor {
  readonly rank: number;
  readonly letters: number;
  readonly underscore: boolean;
}

/**
 * The ten ranked rows. The cell of the name being typed shows the cursor, an underscore or a blank
 * (the name's own character there is not shown).
 */
export function highScoreRows(rows: readonly TableRow[], cursor?: NameCursor): ScreenLine[] {
  return rows.flatMap(({ name, score }, rank) => {
    const row = highScoreTable.firstRow + rank;
    const shown = rank === cursor?.rank && cursor.letters < name.length ? cursor : undefined;
    const letters = Array.from(name).map((character, place) =>
      place === shown?.letters ? (shown.underscore ? '_' : ' ') : character,
    );

    return [
      line(highScoreTable.rankColumn, row, String(rank + 1).padStart(SCORE_PLACES)),
      line(highScoreTable.nameColumn, row, letters.join('')),
      line(highScoreTable.pointsColumn, row, String(score).padStart(SCORE_PLACES)),
    ];
  });
}
