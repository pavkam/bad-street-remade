import {
  type FlowStep,
  type Game,
  LEAVE_KEY,
  type ScreenLine,
  TEXT_HEIGHT,
} from '../game/index.js';
import { ok, requiredAt, validateInteger, validateObject } from '../utils.js';
import type { HighScores } from './index.js';

/** Name entry ends after this many consecutive polls without a key. */
export const NAME_ENTRY_IDLE_POLLS = 7968;

const RANKED_SCORE_FRAMES = 89;
const UNRANKED_SCORE_FRAMES = 70;
const NAME_LENGTH = 3;
const FIRST_ROW = 40;
const NAME_COLUMN = 40;
const STARTING_SCORES = {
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

/** The title and column headings above the ten ranked rows. */
const HEADINGS: readonly ScreenLine[] = [
  { x: 50, top: 28, text: 'THE TOP TEN', align: 'centre' },
  { x: NAME_COLUMN, top: FIRST_ROW - TEXT_HEIGHT, text: 'NAME   SCORE' },
];

/** Rank scores, take initials for a new entry and show the table. */
export function highScores(game: Game): HighScores {
  validateObject(game, 'game');

  const rows = Object.entries(STARTING_SCORES).map(([name, score]) =>
    Object.freeze({ score, name }),
  );
  let entry: HighScores['entry'];
  // Blink phase carries over between cells and entries, even when an edit blanks the cursor.
  let underscore = false;

  function drawTable(typing?: { rank: number; text: string }): void {
    const lines = [...HEADINGS];

    for (const [rank, row] of rows.entries()) {
      const top = FIRST_ROW + rank * TEXT_HEIGHT;

      lines.push(
        { x: 32.5, top, text: String(rank + 1), align: 'right' },
        { x: NAME_COLUMN, top, text: rank === typing?.rank ? typing.text : row.name },
        { x: 70, top, text: String(row.score), align: 'right' },
      );
    }

    game.showCard(lines);
  }

  async function takeName(rank: number): Promise<boolean> {
    const { score } = requiredAt(rows, rank);
    let initials = '';
    let idlePolls = 0;
    let endedByFire = false;

    entry = Object.freeze({
      rank,
      get letters() {
        return initials.length;
      },
      get idlePolls() {
        return idlePolls;
      },
    });

    async function blink(): Promise<void> {
      await game.waitFrame();
      underscore = !underscore;

      // A full name has no cursor. Keep its picture while the blink phase still advances.
      if (initials.length < NAME_LENGTH) {
        const cursor = underscore ? '_' : '';

        drawTable({ rank, text: (initials + cursor).padEnd(NAME_LENGTH) });
      }
    }

    async function waitForRelease(): Promise<void> {
      do {
        await blink();
      } while (!game.isStopped() && game.pollKey() !== undefined);
    }

    try {
      await waitForRelease();

      while (!game.isStopped() && ++idlePolls < NAME_ENTRY_IDLE_POLLS) {
        if (game.readFire()) {
          endedByFire = true;
          break;
        }

        await blink();

        if (game.isStopped()) {
          return false;
        }

        game.boundary('high-score.key');
        const key = game.pollKey();

        if (key === undefined) {
          continue;
        }

        ok(typeof key === 'string', 'Expected a name entry key');
        idlePolls = 0;

        if (key === '\r' || key === LEAVE_KEY) {
          break;
        }

        const erase = key === '\b' && initials.length > 0;

        if (erase || (initials.length < NAME_LENGTH && /^[0-9A-Z]$/.test(key))) {
          if (erase) {
            initials = initials.slice(0, -1);
          } else {
            initials += key;
          }

          // A valid edit blanks the cursor.
          rows[rank] = Object.freeze({ score, name: initials.padEnd(NAME_LENGTH) });
          drawTable();
        }

        await waitForRelease();
      }
    } finally {
      entry = undefined;
    }

    if (!game.isStopped() && initials.length < NAME_LENGTH) {
      rows[rank] = Object.freeze({ score, name: (initials || '?').padEnd(NAME_LENGTH) });
      drawTable();
    }

    return endedByFire;
  }

  return {
    get rows() {
      return rows.slice();
    },
    get leader() {
      return requiredAt(rows, 0);
    },
    get entry() {
      return entry;
    },
    async show(score): Promise<FlowStep> {
      if (score !== undefined) {
        validateInteger(score, 'score');
      }

      ok(entry === undefined, 'Cannot rank a second score during name entry');

      game.beginScreen();

      // Ties stay in arrival order. The demo shows the table without inserting a score.
      const rank = score === undefined ? -1 : rows.findIndex((row) => score > row.score);

      if (score !== undefined && rank >= 0) {
        rows.splice(rank, 0, Object.freeze({ score, name: ' '.repeat(NAME_LENGTH) }));
        rows.pop();
      }

      drawTable();

      if (rank >= 0) {
        while (game.readFire()) {
          await game.clock.waitMilliseconds(0);

          if (game.isStopped()) {
            return 'to-menu';
          }
        }

        // Fire ends both entry and display. Enter ends only entry and leaves at least one frame.
        if (await takeName(rank)) {
          return 'continue';
        }
      }

      const frames = rank >= 0 ? RANKED_SCORE_FRAMES : UNRANKED_SCORE_FRAMES;

      for (let remaining = frames; remaining > 0; remaining--) {
        if (
          (await game.waitFrames(1)) === 'to-menu' ||
          (await game.lobby.checkDemoExit()) === 'to-menu'
        ) {
          return 'to-menu';
        }

        if (!game.session.isDemo && game.readFire()) {
          break;
        }
      }

      return 'continue';
    },
  };
}
