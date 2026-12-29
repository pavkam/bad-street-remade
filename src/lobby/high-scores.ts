import type { FlowStep, Game, KeyPress, ScreenLine } from '../game/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { nowMilliseconds, simulationSteps } from '../timing.js';
import { ok, requiredAt, validateInteger, validateNumber, validateObject } from '../utils.js';
import type { Area } from '../rendering/index.js';
import {
  type HighScore,
  type HighScores,
  SCORE_BACK,
  type ScoreStore,
  SHARE_BUBBLE,
  type ShareResult,
} from './index.js';
import bubble from '../../assets/graphics/scores-bubble.png';

// Accept the current initials after 30 seconds without a key, even if a frame runs late.
const NAME_ENTRY_TIMEOUT_MS = 30_000;

// Blows still thrown when the last life goes are no answer to the name. An attack counts after this
// much peace, or at once when a letter is in.
const FIGHT_OVER_MS = 500;

// A finished game's table leaves time to share the score. The demo's moves on by itself.
const FINISHED_TABLE_MS = 30_000;
const DEMO_TABLE_MS = 3889;
const NAME_LENGTH = 3;
const NO_NAME = '?'.padEnd(NAME_LENGTH);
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

/** What Granny shouts, and what she says once the score is on its way. */
const SHOUTS = {
  offer: ['SHARE!', 'PRESS S'],
  // S may be one of the player's keys, and a blow must not share anything.
  click: ['SHARE!', 'CLICK ME'],
  copied: ['COPIED!', 'PASTE IT'],
  failed: ['OH NO!', 'TRY AGAIN'],
} as const;
// The words stand in the bubble's body, under its tail.
const SHOUT_MIDDLE = SHARE_BUBBLE.left + SHARE_BUBBLE.width / 2;
const SHOUT_WORD = { x: SHOUT_MIDDLE, top: 58, width: 18, height: 5.5 } as const;
const SHOUT_HINT = { x: SHOUT_MIDDLE, top: 65.5, width: 15, height: 3.5 } as const;

const within = ({ left, top, width, height }: Area, x: number, y: number): boolean =>
  x >= left && x < left + width && y >= top && y < top + height;

/**
 * Rank scores, take initials for a new entry and show the table. With a store the player's own scores
 * come back in the next game.
 */
export function highScores(game: Game, store?: ScoreStore): HighScores {
  validateObject(game, 'game');

  const starting: readonly HighScore[] = Object.entries(STARTING_SCORES).map(([name, score]) =>
    Object.freeze({ score, name }),
  );
  let rows = [...starting];
  let entry: HighScores['entry'];
  // The standings on screen when they offer a score to share, and how to draw them again.
  let offer: { readonly score: number; draw(shout: keyof typeof SHOUTS): void } | undefined;
  // A finished game's standings are up. A click on their way out answers them.
  let finished: { left: boolean } | undefined;
  // Blink phase carries over between cells and entries, even when an edit blanks the cursor.
  let underscore = false;

  /** Ties stay in arrival order. The place it took, or -1 when nobody scored lower. */
  function insert(row: HighScore): number {
    const rank = rows.findIndex(({ score }) => row.score > score);

    if (rank >= 0) {
      rows.splice(rank, 0, Object.freeze({ score: row.score, name: row.name }));
      rows.pop();
    }

    return rank;
  }

  const own = (): HighScore[] => rows.filter((row) => !starting.includes(row));

  /** Another tab may have saved scores since. */
  function restore(): void {
    if (store) {
      rows = [...starting];
      store.read().forEach(insert);
    }
  }

  restore();

  /** A name still being typed is saved as it stands, in case the page closes. */
  function save(): void {
    store?.write(own().map(({ name, score }) => ({ name: name.trim() ? name : NO_NAME, score })));
  }

  function drawTable(
    newRank: number,
    cursorText?: string,
    exit?: string,
    shout?: keyof typeof SHOUTS,
  ): void {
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

    if (exit !== undefined || newRank >= 0) {
      lines.push({
        x: 23.75,
        top: 92,
        align: 'centre',
        color: exit === undefined ? gold : ink,
        text: exit ?? (entry ? 'ENTER TO SAVE' : 'NEW HIGH SCORE'),
      });
    }

    if (shout) {
      const [word, hint] = SHOUTS[shout];

      lines.push(
        { ...SHOUT_WORD, align: 'centre', text: word, color: SCREEN_COLORS.ground },
        { ...SHOUT_HINT, align: 'centre', text: hint, color: ink },
      );
    }

    game.showCard(lines, (screen) => {
      screen.draw(0, 0, game.assets.scores, { width: 100, height: 100 });
      screen.fill(cyan, { left: 3.75, top: 21, width: 40, height: 0.5 });

      if (exit !== undefined) {
        screen.fill(gold, SCORE_BACK);
      }

      if (shout) {
        screen.draw(SHARE_BUBBLE.left, SHARE_BUBBLE.top, bubble, {
          width: SHARE_BUBBLE.width,
          height: SHARE_BUBBLE.height,
        });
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
    function take({ key, button }: KeyPress): boolean {
      ok(typeof key === 'string', 'Expected a name entry key');
      const letter = /^[0-9A-Z]$/.test(key);

      // A letter can be one of the keys of the fight too.
      if ((key === '\r' || (letter && button !== undefined)) && !answers()) {
        return false;
      }

      lastInput = nowMilliseconds(game.clock);
      idleMilliseconds = 0;

      if (key === '\r' || key === 'Escape') {
        return true;
      }

      const erase = key === '\b' && initials.length > 0;

      if (erase || (initials.length < NAME_LENGTH && letter)) {
        initials = erase ? initials.slice(0, -1) : initials + key;
        // A valid edit blanks the cursor.
        rows[rank] = Object.freeze({ score, name: initials.padEnd(NAME_LENGTH) });
        save();
        drawTable(rank);
      }

      return false;
    }

    game.keyboard.purpose = 'type';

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
        for (
          let press = game.keyboard.nextPress();
          press !== undefined && !ended;
          press = game.keyboard.nextPress()
        ) {
          ended = take(press);
        }
      }
    } finally {
      entry = undefined;
      game.keyboard.purpose = 'play';
    }

    if (!game.isStopped() && initials.length < NAME_LENGTH) {
      rows[rank] = Object.freeze({
        score,
        name: initials ? initials.padEnd(NAME_LENGTH) : NO_NAME,
      });
    }
  }

  /** Put up the standings with their way out, and the Share bubble when there is a score to share. */
  function showStandings(rank: number, exit: string, score?: number): void {
    const draw = (shout?: keyof typeof SHOUTS): void => drawTable(rank, undefined, exit, shout);

    offer = score === undefined ? undefined : { score, draw };
    draw(offer && (game.keyboard.plays('KeyS') ? 'click' : 'offer'));
  }

  /** Whether the player leaves for the menu before the table's time is up. */
  async function hold(milliseconds: number): Promise<FlowStep> {
    // Blows still thrown when the last life went, or the press that saved the name, do not send the
    // table away.
    let released = !game.readFire();
    let lastAttack = nowMilliseconds(game.clock);

    for (let remaining = simulationSteps(milliseconds); remaining > 0; remaining--) {
      if ((await game.wait()) === 'to-menu' || (await game.lobby.checkDemoExit()) === 'to-menu') {
        return 'to-menu';
      }

      if (finished?.left) {
        break;
      }

      if (!game.readFire()) {
        released = true;
      } else if (released && !game.session.isDemo) {
        const now = nowMilliseconds(game.clock);

        if (now - lastAttack >= FIGHT_OVER_MS) {
          break;
        }

        lastAttack = now;
        released = false;
      }
    }

    return 'continue';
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
    get shareable() {
      return offer?.score;
    },
    shareAt(x, y) {
      validateNumber(x, 'x');
      validateNumber(y, 'y');

      return within(SHARE_BUBBLE, x, y) ? offer?.score : undefined;
    },
    tellShared(result: ShareResult) {
      offer?.draw(result);
    },
    point(x, y, activate) {
      if (!finished || !within(SCORE_BACK, x, y)) {
        return false;
      }

      finished.left ||= activate;

      return true;
    },
    showTable() {
      showStandings(-1, 'ESC  BACK', own()[0]?.score);
    },
    closeTable() {
      offer = undefined;
    },
    async show(score): Promise<FlowStep> {
      if (score !== undefined) {
        validateInteger(score, 'score');
      }

      ok(entry === undefined, 'Cannot rank a second score during name entry');

      game.beginScreen();

      // The demo shows the table without a score. Endless lives earn no place on it either.
      const made = game.godMode ? undefined : score;
      let rank = -1;

      if (made !== undefined) {
        restore();
        rank = insert({ score: made, name: ' '.repeat(NAME_LENGTH) });
      }

      if (rank >= 0) {
        save();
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

        if (game.isStopped()) {
          return 'to-menu';
        }
      }

      if (score === undefined) {
        return hold(DEMO_TABLE_MS);
      }

      try {
        finished = { left: false };
        showStandings(rank, 'ENTER  MENU', made);

        return await hold(FINISHED_TABLE_MS);
      } finally {
        finished = undefined;
        offer = undefined;
      }
    },
  };
}
