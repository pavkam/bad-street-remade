import assert from 'node:assert/strict';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { BadstrGame } from '../../dist/game/controller.js';
import { GameBoundary } from '../../dist/game/boundary.js';
import { replayClock } from './clock.mjs';
import { replayCanvas } from './visible.mjs';
import { entryScoreOf, entryTimeoutOf, nameTilesOf, setScore } from '../adapters/session-probe.mjs';
import { nameRecorder } from './name-record.mjs';
import { packedFromPoints } from '../adapters/bcd-score.mjs';

const FIRST_SEED_FRAME = 5;
const SECOND_DEATH_DELAY = 5;
// KNOWN DIFFERENCE (#1010): the original holds the "STAGE n" card for 75 updates, 25 renders; the game
// holds it for 90, 30 presents. Those five presents are not recorded, so the rest compares.
const ORIGINAL_CARD_RENDERS = 25;
const CARD_PRESENTS = 30;
const KEY_CODES = {
  A: 'KeyA',
  B: 'KeyB',
  C: 'KeyC',
  D: 'KeyD',
  a: 'KeyA',
  star: 'Digit8',
  Backspace: 'Backspace',
  Enter: 'Enter',
};
const KEY_CHARACTERS = {
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  a: 'a',
  star: '*',
  Backspace: '\b',
  Enter: '\r',
};

const NAME_BYTES = 6;

/** The summary of a render, as nameRecorder takes it: the original's bytes as the game holds them. */
function summaryOf({ session }, entry) {
  return [
    session.active.lives,
    session.activePlayerOrdinal,
    [
      entry?.letters ?? 0,
      entry ? entry.rank * NAME_BYTES + entry.letters : 0,
      entryTimeoutOf(entry),
    ],
  ];
}

/** The table as the original keeps it: per row the score, high byte first, and the name tiles. */
function tableOf({ highScores }) {
  return highScores.entries.flatMap((entry) => {
    const score = entryScoreOf(entry);

    return [(score >>> 16) & 0xff, (score >>> 8) & 0xff, score & 0xff, ...nameTilesOf(entry.name)];
  });
}

/**
 * Plays one case of name-cases.mjs on the game, as name-entry.mjs of tools/reference/observations
 * plays it on the original: every presented picture from the seed on is recorded (the same record
 * the original's gives), and onPicture(image) sees it too. Returns that record.
 */
export async function replayNameEntry(spec, graphics, random, onPicture) {
  let drawn = 0;
  let sinceSetup = null;
  const recorder = nameRecorder();
  const complete = Symbol('menu again');
  const clock = replayClock();
  let image;
  const browser = replayCanvas((shown) => {
    image = shown;
  });
  let menuRequests = 0;
  let frame = 0;
  let secondDeathFrame = null;
  let polls = 0;
  let lastEntry;

  const game = new BadstrGame(BUNDLED_ARTWORK, {
    graphics,
    randomInteger(limit) {
      const [bound, value] =
        random[drawn++] ?? assert.fail('more random draws than the original made');

      assert.equal(limit, bound, `random draw ${drawn}`);

      return value;
    },
    clock,
    speaker: { playTone() {}, playNoise() {}, silence() {} },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input wait');
    },
    present(video, mode) {
      browser.present(video, mode);

      let skipped = false;

      if (sinceSetup !== null) {
        sinceSetup++;
        skipped = sinceSetup > ORIGINAL_CARD_RENDERS;
        sinceSetup = sinceSetup < CARD_PRESENTS ? sinceSetup : null;
      }

      if (frame >= FIRST_SEED_FRAME && !skipped) {
        const { highScores } = game.components;

        // The original's cells keep the last entry's end: the game's entry object does too.
        lastEntry = highScores.nameEntry ?? lastEntry;

        onPicture?.(image);
        recorder.render(new Uint8Array(image.data), summaryOf(game.components, lastEntry));
      }
    },
    onBoundary(name, current) {
      const { components, keyboard } = current;

      if (name === GameBoundary.StageSetup && frame >= FIRST_SEED_FRAME) {
        sinceSetup = 0;
      }

      if (name === GameBoundary.MenuReady) {
        if (++menuRequests === 1) {
          keyboard.press('Digit4', '4');
        } else {
          throw complete;
        }
      }

      if (name === GameBoundary.HighScoreKey) {
        const key = spec.keys[polls++];

        if (key !== undefined && key !== null) {
          keyboard.press(KEY_CODES[key], KEY_CHARACTERS[key]);
          keyboard.release(KEY_CODES[key]);
        }
      }

      if (name !== GameBoundary.StageFrameAfter) {
        return;
      }

      frame++;
      const { session, entities } = components;

      if (frame === FIRST_SEED_FRAME) {
        session.active.lives = 1;
        entities.player.health = 0;
        const owner = spec.players === 2 ? session.alternate : session.active;

        setScore(owner, packedFromPoints(spec.points));

        if (spec.players === 2) {
          session.playerCount = 2;
          session.alternate.lives = 1;
        }
      } else if (
        spec.players === 2 &&
        secondDeathFrame === null &&
        session.activePlayerOrdinal === 2
      ) {
        secondDeathFrame = frame + SECOND_DEATH_DELAY;
      } else if (frame === secondDeathFrame) {
        entities.player.health = 0;
      }
    },
  });

  try {
    await game.run();
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return recorder.finish(tableOf(game.components), polls);
  } finally {
    await browser.dispose();
  }

  assert.fail('the game exited before it returned to the menu');
}
