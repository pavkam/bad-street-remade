import type { ScreenLabels } from './screen-labels.js';
import { characterTile, digitTile, fontTiles, GlyphTile, numberTiles } from './font.js';
import { STAGE_NUMBER_CELLS } from './hud-layout.js';
import { MENU_OPTIONS_IN_ORDER, menuKey, type MenuOptionName } from './menu-options.js';
import { Ink, type SceneColor } from '../rendering/palette.js';
import { SCORE_PLACES } from '../session/score-value.js';
import { TileGrid } from '../rendering/video-format.js';

/** What the live glyphs read of the game: the labels the menu and the HUD set before they draw. */
export interface ScreenTextContext {
  readonly labels: ScreenLabels;
}

type LiveGlyph = (game: ScreenTextContext) => number;

type TextPart = string | number | LiveGlyph;

/** One run of glyphs on the screen; `column` and `row` count glyph cells from the upper left. */
export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly glyphs: readonly (number | LiveGlyph)[];
  /** The colour it is drawn in, where it is not the screen's usual one. */
  readonly colour?: SceneColor;
}

/** The only place that spells a position as a column and a row; every screen below states a rule or a named exception. */
function line(column: number, row: number, ...parts: TextPart[]): ScreenLine {
  const glyphs = parts.flatMap<number | LiveGlyph>((part) =>
    typeof part === 'string' ? fontTiles(part) : [part],
  );

  return { column, row, glyphs };
}

/** How many glyph cells a line covers. */
function width(...parts: TextPart[]): number {
  return line(0, 0, ...parts).glyphs.length;
}

/** The column that centres `cells` glyphs, rounding a half cell to the right. */
function centred(cells: number): number {
  return Math.ceil((TileGrid.Columns - cells) / 2);
}

// ---- Live values -------------------------------------------------------------------------------

/** The menu numbers streets from one; `menuStreet` is the zero-based street. */
const street: LiveGlyph = (game) => digitTile(game.labels.menuStreet + 1);
const playerCount: LiveGlyph = (game) => digitTile(game.labels.menuPlayers);
/** "PLAYER" takes an S unless exactly one player is chosen. */
const plural: LiveGlyph = (game) =>
  game.labels.menuPlayers === 1 ? GlyphTile.blank : characterTile('S');
const activePlayer: LiveGlyph = (game) => digitTile(game.labels.turnPlayer);
/** The stage label is the stage number in two cells; a zero tens digit stays blank. */
const stageDigit =
  (cell: number): LiveGlyph =>
  (game) =>
    numberTiles(game.labels.labelledStageNumber, STAGE_NUMBER_CELLS).at(cell) ?? GlyphTile.blank;
const initial =
  (index: number): LiveGlyph =>
  (game) =>
    characterTile(game.labels.leaderName.charAt(index));

// ---- The title menu ----------------------------------------------------------------------------

/** The menu's options are stacked, two rows apart, from row 10, numbered in `MENU_OPTIONS_IN_ORDER`. */
const MENU_OPTIONS = { firstRow: 10, rowStep: 2, keyColumn: 13, labelColumn: 17 } as const;

/**
 * Lays out the menu's option rows. An option is its number ("1 ") and its label; a choice is one option whose label depends on a setting.
 */
function menuOptions(): {
  option(name: MenuOptionName, ...label: TextPart[]): ScreenLine[];
  choice<Name extends string>(
    name: MenuOptionName,
    labels: Record<Name, TextPart[]>,
  ): Record<Name, ScreenLine[]>;
} {
  const lines = (name: MenuOptionName, label: TextPart[]): ScreenLine[] => {
    const row = MENU_OPTIONS.firstRow + MENU_OPTIONS_IN_ORDER.indexOf(name) * MENU_OPTIONS.rowStep;

    return [
      line(MENU_OPTIONS.keyColumn, row, `${menuKey(name)} `),
      line(MENU_OPTIONS.labelColumn, row, ...label),
    ];
  };

  return {
    option: (name, ...label) => lines(name, label),
    choice: (name, labels) =>
      Object.fromEntries(
        Object.entries<TextPart[]>(labels).map(([choice, label]) => [choice, lines(name, label)]),
      ) as Record<keyof typeof labels, ScreenLine[]>,
  };
}

/** Credits list each role, right-aligned to one column, beside its names, which share a second. */
const CREDITS = { firstRow: 19, roleEndColumn: 15, nameColumn: 17 } as const;

function credits(
  roles: readonly (readonly [role: string, names: readonly string[]])[],
): ScreenLine[] {
  let row: number = CREDITS.firstRow;

  return roles.flatMap(([role, names]) => {
    const block = [
      line(CREDITS.roleEndColumn - width(role), row, role),
      ...names.map((name, index) => line(CREDITS.nameColumn, row + index, name)),
    ];

    row += names.length;

    return block;
  });
}

/** The footer fills the bottom rows, each centred. */
function footer(...texts: string[]): ScreenLine[] {
  const firstRow = TileGrid.Rows - texts.length;

  return texts.map((text, index) => line(centred(width(text)), firstRow + index, text));
}

/** Where the stage banners start, in glyph cells (authored by column, not centred). */
const STAGE_BANNER = {
  complete: { column: 12, row: 10 },
  timeBonus: { column: 9, row: 12 },
  start: { column: 15, row: 10 },
} as const;

const options = menuOptions();
const stageOption = options.option('stage', 'STAGE ', street);
const playersOption = options.option('players', playerCount, ' PLAYER', plural);
// Trailing blanks erase the longer word when the device changes.
const controlsOption = options.choice('controls', {
  keyboard: ['KEYBOARD   '],
  joystick: ['JOYSTICK'],
});
const startOption = options.option('start', 'START');

// ---- The high-score screen ---------------------------------------------------------------------

/** The ten ranked rows start at row 10; rank, name and points each have a column. */
export const highScoreTable = {
  firstRow: 10,
  ranks: 10,
  rankColumn: 7,
  nameColumn: 16,
  pointsColumn: 22,
} as const;

/** A row of the table: a rank and a score are right-aligned in the places of a score. */
interface TableRow {
  readonly name: string;
  readonly score: number;
}

/** Where the name being typed has its cursor: the rank of its row, the cell, and whether the underscore shows. */
export interface NameCursor {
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
      place === shown?.letters ? (shown.underscore ? GlyphTile.underscore : ' ') : character,
    );

    return [
      line(highScoreTable.rankColumn, row, String(rank + 1).padStart(SCORE_PLACES)),
      line(highScoreTable.nameColumn, row, ...letters),
      line(highScoreTable.pointsColumn, row, String(score).padStart(SCORE_PLACES)),
    ];
  });
}

/** Where the menu's title starts: two cells left of centre, authored by column. */
const MENU_TITLE = { column: 8, row: 5 } as const;

/**
 * The HUD's own lines (its panel layouts anchor them): the label before the opponent's gauge, the
 * leader's initials, the blank that clears a panel and the one that clears the turn label.
 */
const HUD_TEXT = {
  enemyLabel: { column: 13, row: 2 },
  leaderColumn: 32,
  panelBlank: 17,
  turnBlank: 7,
} as const;

/** The high-score title sits this many rows above the table. */
const TITLE_ROWS_ABOVE_TABLE = 3;

// ---- Every screen ------------------------------------------------------------------------------

// Spaces erase cells even when the ink is blank.
export const screenText = {
  menu: [
    // Exception: the title sits two cells left of centre, its two leading blanks erasing the cells
    // before the words, and is white where the rest is yellow.
    { ...line(MENU_TITLE.column, MENU_TITLE.row, '  BAD STREET BRAWLER'), colour: Ink.white },
    ...stageOption,
    ...playersOption,
    ...startOption,
    ...credits([
      ['PROGRAM', ['ANDREW DAVIE', 'DAVID PENTECOST']],
      ['ART', ['RUSSEL COMTE']],
    ]),
    ...footer('COPYRIGHT ©1987 BEAM SOFTWARE', 'ALL RIGHTS RESERVED'),
  ],
  keyboardControls: controlsOption.keyboard,
  joystickControls: controlsOption.joystick,
  // The HUD draws these four where its panel layouts anchor them.
  opponentLabel: [line(HUD_TEXT.enemyLabel.column, HUD_TEXT.enemyLabel.row, 'ENEMY')],
  leader: [line(HUD_TEXT.leaderColumn, 0, initial(0), initial(1), initial(2), '    ')],
  blankPanel: [line(0, 0, ' '.repeat(HUD_TEXT.panelBlank))],
  blankPlayerTurn: [line(0, 0, ' '.repeat(HUD_TEXT.turnBlank))],
  playerTurn: [line(0, 0, activePlayer, 'UP  S', GlyphTile.scoreLabelEnd)],
  // Exceptions: the stage-complete lines were authored by column, not centred.
  stageComplete: [line(STAGE_BANNER.complete.column, STAGE_BANNER.complete.row, 'STAGE COMPLETE')],
  timeBonus: [
    line(
      STAGE_BANNER.timeBonus.column,
      STAGE_BANNER.timeBonus.row,
      'TIME BONUS 10 ',
      GlyphTile.timesSign,
    ),
  ],
  stageStart: [
    line(STAGE_BANNER.start.column, STAGE_BANNER.start.row, 'STAGE ', stageDigit(0), stageDigit(1)),
  ],
  // The title sits three rows above the table, centred (rounding a half cell left); the column
  // heads start at the name column on the row above the table.
  highScoreTitle: [
    line(
      Math.floor((TileGrid.Columns - width('THE TOP TEN')) / 2),
      highScoreTable.firstRow - TITLE_ROWS_ABOVE_TABLE,
      'THE TOP TEN',
    ),
  ],
  highScoreColumns: [line(highScoreTable.nameColumn, highScoreTable.firstRow - 1, 'NAME   SCORE')],
} as const satisfies Record<string, readonly ScreenLine[]>;
