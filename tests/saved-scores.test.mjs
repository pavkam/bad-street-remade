import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { browserScores } from '../dist/lobby/browser-scores.js';
import { SCORE_BACK, SHARE_BUBBLE } from '../dist/lobby/index.js';
import { STEP_MS } from '../dist/timing.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

/** Scores kept in memory, as a browser keeps them between visits. */
function memory(scores = []) {
  return {
    scores,
    writes: 0,
    read() {
      return this.scores;
    },
    write(own) {
      this.scores = structuredClone(own);
      this.writes++;
    },
  };
}

/** Plays the end of a game that made `score`: types `name`, then does `onTable` on every turn of the table. */
async function finish(scoreStore, score, name = '', { onTable, godMode = false } = {}) {
  const letters = [...name, '\r'];
  let turns = 0;
  const game = createGame({
    ...STAND_IN_DISPLAY,
    ...testHost({
      onBoundary(boundary, current) {
        const typing = current.highScores.entry !== undefined;

        // S is still a letter of the name while it is typed.
        assert.ok(!typing || current.highScores.shareable === undefined);

        // One key every half second and more, so that Enter counts even for a name nobody has begun.
        if (boundary === 'high-score.key' && ++turns % 12 === 0) {
          const key = letters.shift();

          current.keyboard.press(key === '\r' ? 'Enter' : `Key${key}`, key);
          current.keyboard.release(key === '\r' ? 'Enter' : `Key${key}`);
        }

        if (boundary === 'frame.after' && !typing) {
          onTable?.(current);
        }
      },
    }),
    scoreStore,
  });

  game.startSession(game.newGame());
  game.setGodMode(godMode);
  const step = await game.highScores.show(score);

  return { game, step };
}

const centre = ({ left, top, width, height }) => [left + width / 2, top + height / 2];
const leave = (game) => game.lobby.point(...centre(SCORE_BACK), true);

test('a score is still on the table of the next game, among the ones every game starts with', async () => {
  const store = memory();

  await finish(store, 5000, 'ABC', { onTable: leave });
  await finish(store, 20_000, 'XYZ', { onTable: leave });
  assert.deepEqual(store.scores, [
    { name: 'XYZ', score: 20_000 },
    { name: 'ABC', score: 5000 },
  ]);

  const { rows, leader } = createGame({ scoreStore: store }).highScores;

  assert.equal(rows.length, 10);
  assert.deepEqual({ ...leader }, { name: 'XYZ', score: 20_000 });
  assert.equal(rows[1].name, 'AMB');
  assert.deepEqual({ ...rows[9] }, { name: 'ABC', score: 5000 });
  assert.equal(createGame().highScores.leader.name, 'AMB', 'a game without a store is a fresh one');
});

test('a score below the table and the scores of the demo and of god mode are not saved', async () => {
  const store = memory();

  await finish(store, 100, '', { onTable: leave });
  const { game } = await finish(store, 500_000, '', { godMode: true, onTable: leave });

  assert.equal(game.highScores.leader.name, 'AMB');
  await createGame({ ...STAND_IN_DISPLAY, ...testHost(), scoreStore: store }).highScores.show();
  assert.equal(store.writes, 0);
});

test('a score saved by another tab in the meantime stays', async () => {
  const store = memory();
  const { game } = await finish(store, 20_000, 'ONE', { onTable: leave });

  await finish(store, 30_000, 'TWO', { onTable: leave });
  store.scores.push({ name: 'TAB', score: 15_000 });
  game.setGodMode(false);

  const shown = game.highScores.show(9000);

  leave(game);
  game.stop();
  await shown;
  assert.deepEqual(
    store.scores.map(({ name }) => name),
    ['TWO', 'ONE', 'TAB', '?  '],
  );
});

test('a finished game offers its own score to share, ranked or not, until its table goes', async () => {
  for (const [score, name] of [
    [345_678, 'ABC'],
    [100, ''],
  ]) {
    const offered = new Set();
    const { game, step } = await finish(memory(), score, name, {
      onTable(current) {
        const { highScores } = current;

        // The table stops accepting clicks once it is on its way out.
        if (highScores.shareable !== undefined) {
          offered.add(highScores.shareAt(...centre(SHARE_BUBBLE)));
          assert.equal(highScores.shareAt(...centre(SCORE_BACK)), undefined);
          highScores.tellShared('copied');
        }
      },
    });

    assert.deepEqual([...offered], [score]);
    assert.equal(step, 'continue');
    assert.equal(game.highScores.shareable, undefined);
    assert.equal(leave(game), false, 'nothing is left to click');
  }
});

test('the standings opened from a menu offer the best score the player made, and none before the first', () => {
  const store = memory([{ name: 'ABC', score: 5000 }]);
  const played = createGame({ ...STAND_IN_DISPLAY, ...testHost(), scoreStore: store }).highScores;

  assert.equal(played.shareable, undefined);
  played.showTable();
  assert.equal(played.shareable, 5000);
  played.closeTable();
  assert.equal(played.shareable, undefined);

  const fresh = createGame({ ...STAND_IN_DISPLAY, ...testHost(), scoreStore: memory() }).highScores;

  fresh.showTable();
  assert.equal(fresh.shareable, undefined);
  assert.equal(fresh.shareAt(...centre(SHARE_BUBBLE)), undefined);
});

test('punches still flying after the last life do not send the table away', async () => {
  let turns = 0;
  const host = testHost({
    onBoundary(name, game) {
      if (name === 'frame.after' && ++turns <= 40) {
        // A press every other turn is a fight, not an answer.
        if (turns % 2) {
          game.keyboard.press('Enter', '\r');
        } else {
          game.keyboard.release('Enter');
        }
      } else if (turns === 60) {
        game.keyboard.press('Enter', '\r');
      }
    },
  });
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  game.startSession(game.newGame());
  assert.equal(await game.highScores.show(100), 'continue');
  assert.ok(turns >= 60 && turns <= 62, `left after ${turns} turns`);
  assert.ok(turns * STEP_MS < 30_000);
});

test('the browser gives back only scores that the game could have made', (t) => {
  const kept = new Map();
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
    },
  });
  t.after(() => {
    if (before) {
      Object.defineProperty(globalThis, 'localStorage', before);
    } else {
      delete globalThis.localStorage;
    }
  });

  assert.deepEqual(browserScores.read(), []);

  const good = [
    { name: 'ABC', score: 5000 },
    { name: '?  ', score: 0 },
  ];

  browserScores.write(good);
  assert.deepEqual(browserScores.read(), good);
  const [key] = kept.keys();

  assert.match(key, /bad-street/);

  for (const [text, expected] of [
    ['not json', []],
    ['{"name":"ABC"}', []],
    [
      JSON.stringify([
        null,
        7,
        { name: 'ABCD', score: 1 },
        { name: 'abc', score: 1 },
        { name: 'ABC', score: -1 },
        { name: 'ABC', score: 1.5 },
        { name: 'ABC', score: 1_000_000 },
        { name: 'ABC', score: '9' },
        good[0],
      ]),
      [good[0]],
    ],
  ]) {
    kept.set(key, text);
    assert.deepEqual(browserScores.read(), expected);
  }

  t.mock.method(console, 'warn', () => {});
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('storage is switched off');
    },
  });
  assert.deepEqual(browserScores.read(), []);
  browserScores.write(good);
  assert.equal(console.warn.mock.callCount(), 1);
});
