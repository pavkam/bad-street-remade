import type { GameComponents } from '../game/components.js';
import { requiredAt } from '../game/encoding.js';

type LiveGlyph = (game: GameComponents) => number;

export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly glyphs: readonly (number | LiveGlyph)[];
}

const bonusMark = 15;
const scoreMark = 46;
const copyrightSign = [44, 45];
const firstDigit = 1;
const firstCapital = 18;

// Live text fields store an ASCII digit or capital; the value before '0' is a blank.
function storedCharacter(code: number): number {
  return code - '0'.charCodeAt(0) + firstDigit;
}

export function fontGlyphs(text: string): number[] {
  const glyphs: number[] = [];

  for (const character of text) {
    if (character === ' ') {
      glyphs.push(0);
    } else if (character === '©') {
      glyphs.push(...copyrightSign);
    } else if (character >= 'A' && character <= 'Z') {
      glyphs.push(firstCapital + character.charCodeAt(0) - 'A'.charCodeAt(0));
    } else if (character >= '0' && character <= '9') {
      glyphs.push(storedCharacter(character.charCodeAt(0)));
    } else {
      throw new Error(`The screen font has no glyph for ${JSON.stringify(character)}`);
    }
  }

  return glyphs;
}

function line(column: number, row: number, ...parts: (string | number | LiveGlyph)[]): ScreenLine {
  const glyphs = parts.flatMap<number | LiveGlyph>((part) =>
    typeof part === 'string' ? fontGlyphs(part) : [part],
  );

  return { column, row, glyphs };
}

const stageSelection: LiveGlyph = (game) => storedCharacter(game.session.menuStageCharacter);
const playerCount: LiveGlyph = (game) => storedCharacter(game.session.menuPlayerMarker);
const plural: LiveGlyph = (game) => storedCharacter(game.session.menuDeviceMarker);
const activePlayer: LiveGlyph = (game) => storedCharacter(game.hud.playerTurnCharacter);
const stageTens: LiveGlyph = (game) => storedCharacter(game.hud.stageLabelTens);
const stageOnes: LiveGlyph = (game) => storedCharacter(game.hud.stageLabelOnes);
const initial =
  (index: number): LiveGlyph =>
  (game) =>
    storedCharacter(requiredAt(game.hud.leaderName, index));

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
  playerTurn: [line(0, 0, activePlayer, 'UP  S', scoreMark)],
  stageComplete: [line(12, 10, 'STAGE COMPLETE')],
  timeBonus: [line(9, 12, 'TIME BONUS 10 ', bonusMark)],
  stageStart: [line(15, 10, 'STAGE ', stageTens, stageOnes)],
  highScoreTitle: [line(14, 7, 'THE TOP TEN')],
  highScoreColumns: [line(16, 9, 'NAME   SCORE')],
} as const satisfies Record<string, readonly ScreenLine[]>;
