import type { GameHud } from '../session/hud.js';
import type { PlayerSession } from '../session/players.js';
import { characterTile, digitTile, fontTiles, GlyphTile, numberTiles } from './font.js';
import { STAGE_NUMBER_CELLS } from './hud-layout.js';
import { TileGrid } from '../rendering/video-format.js';

/** What the live glyphs read of the game: the menu choices and the HUD labels. */
export interface ScreenTextContext {
  readonly session: Pick<PlayerSession, 'menuStreet' | 'menuPlayers'>;
  readonly hud: Pick<GameHud, 'turnPlayer' | 'labelledStageNumber' | 'leaderName'>;
}

type LiveGlyph = (game: ScreenTextContext) => number;

type TextPart = string | number | LiveGlyph;

/** One run of glyphs on the screen; `column` and `row` count glyph cells from the upper left. */
export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly glyphs: readonly (number | LiveGlyph)[];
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
const street: LiveGlyph = (game) => digitTile(game.session.menuStreet + 1);
const playerCount: LiveGlyph = (game) => digitTile(game.session.menuPlayers);
/** "PLAYER" takes an S unless exactly one player is chosen. */
const plural: LiveGlyph = (game) =>
  game.session.menuPlayers === 1 ? GlyphTile.blank : characterTile('S');
const activePlayer: LiveGlyph = (game) => digitTile(game.hud.turnPlayer);
/** The stage label is the stage number in two cells; a zero tens digit stays blank. */
const stageDigit =
  (cell: number): LiveGlyph =>
  (game) =>
    numberTiles(game.hud.labelledStageNumber, STAGE_NUMBER_CELLS).at(cell) ?? GlyphTile.blank;
const initial =
  (index: number): LiveGlyph =>
  (game) =>
    characterTile(game.hud.leaderName.charAt(index));

// ---- The title menu ----------------------------------------------------------------------------

/** The menu's options are numbered from one and stacked, two rows apart, from row 10. */
const MENU_OPTIONS = { firstRow: 10, rowStep: 2, keyColumn: 13, labelColumn: 17 } as const;

/**
 * Hands out the menu's option rows in the order they are asked for. An option is its number
 * ("1 ") and its label; a choice is one option whose label depends on a setting.
 */
function menuOptions(): {
  option(...label: TextPart[]): ScreenLine[];
  choice<Name extends string>(labels: Record<Name, TextPart[]>): Record<Name, ScreenLine[]>;
} {
  let taken = 0;

  const rowOfNext = (): { number: number; row: number } => {
    const number = ++taken;

    return { number, row: MENU_OPTIONS.firstRow + (number - 1) * MENU_OPTIONS.rowStep };
  };

  const lines = (
    { number, row }: { number: number; row: number },
    label: TextPart[],
  ): ScreenLine[] => [
    line(MENU_OPTIONS.keyColumn, row, `${String(number)} `),
    line(MENU_OPTIONS.labelColumn, row, ...label),
  ];

  return {
    option: (...label) => lines(rowOfNext(), label),
    choice: (labels) => {
      const slot = rowOfNext();

      return Object.fromEntries(
        Object.entries<TextPart[]>(labels).map(([name, label]) => [name, lines(slot, label)]),
      ) as Record<keyof typeof labels, ScreenLine[]>;
    },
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

const options = menuOptions();
const stageOption = options.option('STAGE ', street);
const playersOption = options.option(playerCount, ' PLAYER', plural);
// Trailing blanks erase the longer word when the device changes.
const controlsOption = options.choice({ keyboard: ['KEYBOARD   '], joystick: ['JOYSTICK'] });
const startOption = options.option('START');

// ---- The high-score screen ---------------------------------------------------------------------

/** The ten ranked rows start at row 10; rank, name and points each have a column. */
export const highScoreTable = {
  firstRow: 10,
  ranks: 10,
  rankColumn: 7,
  nameColumn: 16,
  pointsColumn: 22,
} as const;

// ---- Every screen ------------------------------------------------------------------------------

// Spaces erase cells even when the ink is blank.
export const screenText = {
  menu: [
    // Exception: the title sits two cells left of centre, its two leading blanks erasing the cells before the words.
    line(8, 5, '  BAD STREET BRAWLER'),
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
  opponentLabel: [line(13, 2, 'ENEMY')],
  leader: [line(32, 0, initial(0), initial(1), initial(2), '    ')],
  blankPanel: [line(0, 0, ' '.repeat(17))],
  blankPlayerTurn: [line(0, 0, ' '.repeat(7))],
  playerTurn: [line(0, 0, activePlayer, 'UP  S', GlyphTile.scoreLabelEnd)],
  // Exceptions: the stage-complete lines were authored by column, not centred.
  stageComplete: [line(12, 10, 'STAGE COMPLETE')],
  timeBonus: [line(9, 12, 'TIME BONUS 10 ', GlyphTile.timesSign)],
  stageStart: [line(15, 10, 'STAGE ', stageDigit(0), stageDigit(1))],
  // The title sits three rows above the table, centred (rounding a half cell left); the column
  // heads start at the name column on the row above the table.
  highScoreTitle: [
    line(
      Math.floor((TileGrid.Columns - width('THE TOP TEN')) / 2),
      highScoreTable.firstRow - 3,
      'THE TOP TEN',
    ),
  ],
  highScoreColumns: [line(highScoreTable.nameColumn, highScoreTable.firstRow - 1, 'NAME   SCORE')],
} as const satisfies Record<string, readonly ScreenLine[]>;
