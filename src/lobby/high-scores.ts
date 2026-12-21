import { type FlowStep, type Game, LEAVE_KEY, type ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { nowMilliseconds, simulationSteps } from '../timing.js';
import { ok, requiredAt, validateInteger, validateObject } from '../utils.js';
import { type HighScores, SCORE_BACK } from './index.js';

// Accept the current initials after 30 seconds without a key, even if a frame runs late.
const NAME_ENTRY_TIMEOUT_MS = 30_000;

// Blows still thrown when the last life goes are no answer to the name. An attack counts after this
// much peace, or at once when a letter is in.
const FIGHT_OVER_MS = 500;

const RANKED_SCORE_MS = 4944;
const UNRANKED_SCORE_MS = 3889;
const NAME_LENGTH = 3;
const FIRST_ROW = 24;
const ROW_HEIGHT = 6.5;
const NAME_COLUMN = 17.5;
const SCORE_COLUMN = 43.75;
const { text: gold, highlight: white, cyan, coral, ink } = SCREEN_COLORS;
const PODIUM = [gold, white, coral];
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
  { x: 23.75, top: 5, text: 'HIGH SCORES', align: 'centre', width: 41.25, height: 7, color: gold },
  { x: 3.75, top: 16, text: 'RANK', color: cyan },
  { x: NAME_COLUMN, top: 16, text: 'NAME', color: cyan },
  { x: SCORE_COLUMN, top: 16, text: 'SCORE', align: 'right', color: cyan },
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

  function drawTable(newRank: number, cursorText?: string, browsing = false): void {
    const lines = [...HEADINGS];

    for (const [rank, row] of rows.entries()) {
      const top = FIRST_ROW + rank * ROW_HEIGHT;
      const color = rank === newRank ? ink : (PODIUM[rank] ?? white);

      lines.push(
        { x: 11.25, top, text: String(rank + 1).padStart(2, '0'), align: 'right', color },
        {
          x: NAME_COLUMN,
          top,
          text: rank === newRank ? (cursorText ?? row.name) : row.name,
          color,
        },
        { x: SCORE_COLUMN, top, text: String(row.score), align: 'right', color },
      );
    }

    if (browsing || newRank >= 0) {
      lines.push({
        x: 23.75,
        top: 92,
        align: 'centre',
        color: browsing ? ink : gold,
        text: browsing ? 'ESC  BACK' : entry ? 'ENTER TO SAVE' : 'NEW HIGH SCORE',
      });
    }

    game.showCard(lines, (screen) => {
      screen.draw(0, 0, game.assets.scores, { width: 100, height: 100 });
      screen.fill(cyan, { left: 3.75, top: 21, width: 40, height: 0.5 });

      if (browsing) {
        screen.fill(gold, SCORE_BACK);
      }

      if (newRank >= 0) {
        screen.fill(cyan, {
          left: 2.75,
          top: FIRST_ROW + newRank * ROW_HEIGHT - 1,
          width: 42,
          height: 6,
        });
      }
    });
  }

  async function takeName(rank: number): Promise<void> {
    const { score } = requiredAt(rows, rank);
    let initials = '';
    let lastInput = nowMilliseconds(game.clock);
    let lastAttack = lastInput;
    let idleMilliseconds = 0;

    entry = Object.freeze({
      rank,
      get letters() {
        return initials.length;
      },
      get idleMilliseconds() {
        return idleMilliseconds;
      },
    });

    async function blink(): Promise<void> {
      await game.waitFrame();
      idleMilliseconds = nowMilliseconds(game.clock) - lastInput;
      underscore = !underscore;

      // A full name has no cursor. Keep its picture while the blink phase still advances.
      if (initials.length < NAME_LENGTH) {
        const cursor = underscore ? '_' : '';

        drawTable(rank, (initials + cursor).padEnd(NAME_LENGTH));
      }
    }

    /** Whether an attack is an answer, not the tail of the fight that cost the last life. */
    function answers(): boolean {
      const now = nowMilliseconds(game.clock);
      const sinceAttack = now - lastAttack;

      lastAttack = now;

      return initials.length > 0 || sinceAttack >= FIGHT_OVER_MS;
    }

    /** One key of the name. True when it ends the entry. */
    function take(key: string): boolean {
      ok(typeof key === 'string', 'Expected a name entry key');

      if (key === '\r' && !answers()) {
        return false;
      }

      lastInput = nowMilliseconds(game.clock);
      idleMilliseconds = 0;

      if (key === '\r' || key === LEAVE_KEY || key === 'Escape') {
        return true;
      }

      const erase = key === '\b' && initials.length > 0;

      if (erase || (initials.length < NAME_LENGTH && /^[0-9A-Z]$/.test(key))) {
        initials = erase ? initials.slice(0, -1) : initials + key;
        // A valid edit blanks the cursor.
        rows[rank] = Object.freeze({ score, name: initials.padEnd(NAME_LENGTH) });
        drawTable(rank);
      }

      return false;
    }

    try {
      // Whatever was pressed before the table came up belongs to the fight.
      await blink();
      game.pollKey();

      let ended = false;

      while (!ended && !game.isStopped() && idleMilliseconds < NAME_ENTRY_TIMEOUT_MS) {
        if (game.readFire() && answers()) {
          break;
        }

        await blink();

        if (game.isStopped()) {
          return;
        }

        if (idleMilliseconds >= NAME_ENTRY_TIMEOUT_MS) {
          break;
        }

        game.boundary('high-score.key');

        // Several letters can arrive in one turn, and each one counts.
        for (let key = game.nextKey(); key !== undefined && !ended; key = game.nextKey()) {
          ended = take(key);
        }
      }
    } finally {
      entry = undefined;
    }

    if (!game.isStopped() && initials.length < NAME_LENGTH) {
      rows[rank] = Object.freeze({ score, name: (initials || '?').padEnd(NAME_LENGTH) });
    }

    if (!game.isStopped()) {
      drawTable(rank);
    }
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
    showTable() {
      drawTable(-1, undefined, true);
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

      drawTable(rank);

      if (rank >= 0) {
        while (game.readFire()) {
          await game.clock.waitMilliseconds(0);

          if (game.isStopped()) {
            return 'to-menu';
          }
        }

        await takeName(rank);
      }

      const milliseconds = rank >= 0 ? RANKED_SCORE_MS : UNRANKED_SCORE_MS;

      // The press that saved the name must not also send the finished table away.
      let released = !game.readFire();

      for (let remaining = simulationSteps(milliseconds); remaining > 0; remaining--) {
        if ((await game.wait()) === 'to-menu' || (await game.lobby.checkDemoExit()) === 'to-menu') {
          return 'to-menu';
        }

        if (!game.readFire()) {
          released = true;
        } else if (released && !game.session.isDemo) {
          break;
        }
      }

      return 'continue';
    },
  };
}
