import { requiredAt } from '../encoding.js';
import { highScoreTable } from '../ui/screen-text.js';
import { NAME_LENGTH } from './name-entry.js';
import { compareScores, type Score, scoreFromPoints } from './score-value.js';

/** One row of the table: a score and the initials of the player who earned it (spaces are blank). */
export interface HighScoreEntry {
  score: Score;
  name: string;
}

/** The name of a row nobody has typed into yet. */
export const BLANK_NAME = ' '.repeat(NAME_LENGTH);

/** The initials and points a new game starts with, best first (the original game's table). */
const STARTING_SCORES: Readonly<Record<string, number>> = {
  AMB: 9820,
  NSB: 9780,
  BOG: 8180,
  RIC: 8160,
  TEX: 7770,
  RAY: 6070,
  NMB: 6010,
  DAV: 5760,
  BSB: 2250,
  WIL: 1730,
};

/** The ranked rows of the table, best first: a new score takes its place and the last row falls off. */
export class HighScoreTable {
  readonly rows: HighScoreEntry[] = Object.entries(STARTING_SCORES).map(([name, points]) => ({
    score: scoreFromPoints(points),
    name,
  }));

  constructor() {
    if (this.rows.length !== highScoreTable.ranks) {
      throw new RangeError(`The table has ${String(highScoreTable.ranks)} ranks`);
    }
  }

  /** The best score, which the HUD shows beside the players' scores. */
  get leader(): HighScoreEntry {
    return requiredAt(this.rows, 0);
  }

  /**
   * Puts a score in at its rank, below every score at least as high, with a blank name to type into;
   * the rows below it move down and the last falls off. Gives the rank, or undefined when the score
   * is too low to rank.
   */
  insert(score: Score): number | undefined {
    const rank = this.rows.findIndex((row) => compareScores(score, row.score) > 0);

    if (rank < 0) {
      return undefined;
    }

    this.rows.splice(rank, 0, { score, name: BLANK_NAME });
    this.rows.pop();

    return rank;
  }
}
