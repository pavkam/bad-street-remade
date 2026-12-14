import type { GameComponents } from '../game/components.js';
import { stageNumberDigits } from '../game/session/stage-number.js';
import { characterTile, digitTile, fontTiles, GlyphTile } from './font.js';

type LiveGlyph = (game: GameComponents) => number;

export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly glyphs: readonly (number | LiveGlyph)[];
}

function line(column: number, row: number, ...parts: (string | number | LiveGlyph)[]): ScreenLine {
  const glyphs = parts.flatMap<number | LiveGlyph>((part) =>
    typeof part === 'string' ? fontTiles(part) : [part],
  );

  return { column, row, glyphs };
}

/** The menu numbers streets from one; `menuStage` is the zero-based street. */
const stageSelection: LiveGlyph = (game) => digitTile(game.session.menuStage + 1);
const playerCount: LiveGlyph = (game) => digitTile(game.session.menuPlayers);
/** "PLAYER" takes an S unless exactly one player is chosen. */
const plural: LiveGlyph = (game) =>
  game.session.menuPlayers === 1 ? GlyphTile.blank : characterTile('S');
const activePlayer: LiveGlyph = (game) => digitTile(game.hud.turnPlayer);
/** The stage label leaves a zero tens digit blank. */
const stageTens: LiveGlyph = (game) => {
  const { tens } = stageNumberDigits(game.hud.labelledStageNumber);

  return tens === 0 ? GlyphTile.blank : digitTile(tens);
};

const stageOnes: LiveGlyph = (game) =>
  digitTile(stageNumberDigits(game.hud.labelledStageNumber).ones);
const initial =
  (index: number): LiveGlyph =>
  (game) =>
    characterTile(game.hud.leaderName.charAt(index));

// Positions are glyph columns and rows. Spaces erase cells even when the ink is blank.
export const highScoreTable = {
  firstRow: 10,
  ranks: 10,
  rankColumn: 7,
  nameColumn: 16,
  pointsColumn: 22,
} as const;

export const screenText = {
  menu: [
    line(8, 5, '  BAD STREET BRAWLER'),
    line(13, 10, '1 '),
    line(17, 10, 'STAGE ', stageSelection),
    line(13, 12, '2 '),
    line(17, 12, playerCount, ' PLAYER', plural),
    line(13, 16, '4 '),
    line(17, 16, 'START'),
    line(8, 19, 'PROGRAM'),
    line(17, 19, 'ANDREW DAVIE'),
    line(17, 20, 'DAVID PENTECOST'),
    line(12, 21, 'ART'),
    line(17, 21, 'RUSSEL COMTE'),
    line(5, 23, 'COPYRIGHT ©1987 BEAM SOFTWARE'),
    line(11, 24, 'ALL RIGHTS RESERVED'),
  ],
  keyboardControls: [line(13, 14, '3 '), line(17, 14, 'KEYBOARD   ')],
  joystickControls: [line(13, 14, '3 '), line(17, 14, 'JOYSTICK')],
  opponentLabel: [line(13, 2, 'ENEMY')],
  leader: [line(32, 0, initial(0), initial(1), initial(2), '    ')],
  // The following three labels are anchored by the active player's HUD layout.
  blankPanel: [line(0, 0, ' '.repeat(17))],
  blankPlayerTurn: [line(0, 0, ' '.repeat(7))],
  playerTurn: [line(0, 0, activePlayer, 'UP  S', GlyphTile.scoreLabelEnd)],
  stageComplete: [line(12, 10, 'STAGE COMPLETE')],
  timeBonus: [line(9, 12, 'TIME BONUS 10 ', GlyphTile.timesSign)],
  stageStart: [line(15, 10, 'STAGE ', stageTens, stageOnes)],
  highScoreTitle: [line(14, 7, 'THE TOP TEN')],
  highScoreColumns: [line(16, 9, 'NAME   SCORE')],
} as const satisfies Record<string, readonly ScreenLine[]>;
