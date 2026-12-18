import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { NAME_ENTRY_IDLE_POLLS } from '../dist/lobby/high-scores.js';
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

function enterName(score, readNameKey) {
  return runHighScoreScreen(
    createGame(),
    {
      async renderFrame() {},
      async waitFrames() {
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

test('typing restarts the full idle wait before accepting a short name', async () => {
  let polls = 0;
  const { table, entry } = await enterName(10000, () => (++polls === 3 ? 'A' : undefined));

  assert.equal(polls, 3 + NAME_ENTRY_IDLE_POLLS - 1);
  assert.equal(entry.idlePolls, NAME_ENTRY_IDLE_POLLS);
  assert.equal(table.entry, undefined);
  assert.equal(table.leader.name, 'A  ');
});

test('an invalid score is rejected before the table or screen changes', async () => {
  const { highScores } = createGame();
  const original = highScores.rows;

  await assert.rejects(highScores.show(-1), RangeError);
  await assert.rejects(highScores.show('1'), TypeError);
  assert.deepEqual(highScores.rows, original);
});
