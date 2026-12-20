import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { STEP_MS } from '../dist/timing.js';
import { runHighScoreScreen } from './adapters/high-score-screen.mjs';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

/** Ends the name of a ranked score with one key, held; how many frames the table then stays up. */
async function tableFramesAfter(code, key) {
  let polls = 0;
  let tableFrames = 0;
  const host = testHost({
    onBoundary(name, game) {
      if (name === 'high-score.key' && ++polls === 1) {
        game.keyboard.press(code, key);
      }

      if (name === 'frame.after' && polls > 0 && game.highScores.entry === undefined) {
        tableFrames++;
      }
    },
  });
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  game.startSession(game.newGame(1));
  assert.equal(await game.highScores.show(500_000), 'continue');
  assert.ok(polls > 0, 'a name was asked for');

  return tableFrames;
}

// Both keys are the attack button, but Enter also ends the name as a typed key: the game then first looks at
// the button with the table up. The number pad's 5 ends the name as fire, which leaves the table at once.
test('fire that ends the name leaves the table too, and Enter shows it for a frame', async () => {
  assert.equal(await tableFramesAfter('Numpad5', 'Clear'), 0);
  assert.equal(await tableFramesAfter('Enter', 'Enter'), 1);
});

test('a tap during the first player’s score table preserves the other player’s turn', async () => {
  const game = createGame({ ...STAND_IN_DISPLAY, ...testHost() });

  game.startSession(game.newGame(2));
  game.session.active.lives = 0;
  game.keyboard.press('Enter');
  game.keyboard.release('Enter');
  assert.equal(await game.highScores.show(0), 'continue');
  assert.ok(game.session.passTurn());
  assert.equal(game.session.turn, 'second');
});

function enterName(score, readNameKey) {
  return runHighScoreScreen(
    createGame(),
    {
      async waitFrame() {},
      async wait() {
        return 'continue';
      },
      readFire: () => false,
      pollKey: () => undefined,
      readNameKey,
      async waitMilliseconds() {},
    },
    score,
  );
}

test('initials accept only digits and capitals, up to three characters', async () => {
  const keys = [':', ';', '<', '=', '>', '?', '@', 'a', ' ', 'AB', 'Tab', '0', '9', 'A', 'Z'];
  const { table } = await enterName(10000, () => keys.shift() ?? '\r');

  assert.equal(table.leader.name, '09A');
});

test('Backspace erases one initial, including in a full name, and stops at empty', async () => {
  const keys = ['A', '\b', '\b', 'X', 'Y', 'Q', '\b', 'Z'];
  const { table } = await enterName(10000, () => keys.shift() ?? '\r');

  assert.equal(table.leader.name, 'XYZ');
});

test('a tied score follows the earlier player and a blank name shows a question mark', async () => {
  const { table } = await enterName(9820, () => '\r');

  assert.equal(table.rows.length, 10);
  assert.deepEqual(table.rows.slice(0, 2), [
    { name: 'AMB', score: 9820 },
    { name: '?  ', score: 9820 },
  ]);
});

const timeoutTicks = Math.round(30_000 / STEP_MS);

for (const [typed, expected] of [
  ['', '?  '],
  ['A', 'A  '],
  ['ABC', 'ABC'],
]) {
  test(`initials "${typed}" are accepted after 30 seconds without a key`, async () => {
    const keys = [...typed];
    let lastInput = 0;
    let finished;
    const host = testHost({
      onBoundary(name, current) {
        const tick = current.clock.readTick();

        if (name === 'high-score.key' && keys.length && tick - lastInput === timeoutTicks - 1) {
          const key = keys.shift();

          current.keyboard.press(`Key${key}`, key);
          current.keyboard.release(`Key${key}`);
          lastInput = tick;
        }

        if (name === 'frame.before' && !current.highScores.entry) {
          finished ??= tick;
        }
      },
    });
    const game = createGame({ ...STAND_IN_DISPLAY, ...host });

    game.startSession(game.newGame(1));
    await game.highScores.show(10000);
    assert.deepEqual(keys, []);
    assert.equal(finished - lastInput, timeoutTicks);
    assert.equal(game.highScores.entry, undefined);
    assert.equal(game.highScores.leader.name, expected);
  });
}

test('a late frame counts towards the 30 seconds of inactivity', async () => {
  let polls = 0;
  const host = testHost({
    onBoundary(name) {
      if (name === 'high-score.key' && ++polls === 1) {
        host.clock.tick += timeoutTicks;
      }
    },
  });
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  game.startSession(game.newGame(1));
  await game.highScores.show(10000);
  assert.equal(game.highScores.leader.name, '?  ');
  assert.equal(polls, 1);
});

test('the browser clock expires at 30,000 milliseconds even with very few input polls', async () => {
  const polls = [];
  const host = testHost({
    onBoundary(name) {
      if (name === 'high-score.key') {
        polls.push(host.clock.readMilliseconds());
      }
    },
  });
  const readings = [1000, 1055, 30999, 31000];

  host.clock.readMilliseconds = () =>
    readings[host.clock.tick] ??
    readings.at(-1) + (host.clock.tick - readings.length + 1) * STEP_MS;
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  game.startSession(game.newGame(1));
  const wait = game.waitFrame;

  game.waitFrame = async () => {
    if (host.clock.tick < readings.length - 1) {
      host.clock.tick++;
    } else {
      await wait();
    }
  };

  await game.highScores.show(10000);
  assert.deepEqual(polls, [30999]);
  assert.equal(game.highScores.leader.name, '?  ');
});

test('an invalid score is rejected before the table or screen changes', async () => {
  const { highScores } = createGame();
  const original = highScores.rows;

  await assert.rejects(highScores.show(-1), RangeError);
  await assert.rejects(highScores.show('1'), TypeError);
  assert.deepEqual(highScores.rows, original);
});
