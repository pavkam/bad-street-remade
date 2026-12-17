import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game/game.js';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { STAND_IN_ARTWORK } from './adapters/stand-in-artwork.mjs';

/** A game on a clock the test moves: `frames(n)` gives the tick each of the next frames was shown on. */
function pacedGame(startTick = 0) {
  const clock = {
    tick: startTick,
    readTick: () => clock.tick,
    async waitForNextTick(previous) {
      assert.equal(previous, clock.tick);

      return ++clock.tick;
    },
  };
  const shown = [];
  const game = new Game(
    { artwork: STAND_IN_ARTWORK },
    {
      clock,
      randomInteger: () => 0,
      keyboard: new BrowserKeyboard(),
      speaker: { playTone() {}, playNoise() {}, silence() {} },
      async waitMilliseconds() {},
      async yieldInput() {},
      present: () => shown.push(clock.tick),
    },
  );

  return {
    game,
    clock,
    shown,
    async frames(count) {
      const first = shown.length;

      for (let frame = 0; frame < count; frame++) {
        await game.renderFrame();
      }

      return shown.slice(first);
    },
  };
}

test('a frame is shown each tick', async () => {
  assert.deepEqual(await pacedGame().frames(4), [1, 2, 3, 4]);
});

test('late frames are caught up', async () => {
  const { clock, frames } = pacedGame();

  await frames(2);
  clock.tick += 4;
  assert.deepEqual(await frames(6), [6, 6, 6, 6, 7, 8]);
});

test('after a pause the game goes on from where it is, however long the clock has run', async () => {
  const { clock, frames } = pacedGame();

  await frames(2);
  clock.tick += 100_000;
  assert.deepEqual(await frames(3), [100_002, 100_003, 100_004]);
});

test('the opening pictures stay three seconds each, or until a key', async () => {
  const { game, clock, shown } = pacedGame();

  await game.lobby.open();
  assert.deepEqual(shown, [0, 54]);
  assert.equal(clock.tick, 108);

  const hurried = pacedGame();

  hurried.game.keyboard.press('Enter', '\r');
  await hurried.game.lobby.open();
  assert.deepEqual(hurried.shown, [0, 1]);
});
