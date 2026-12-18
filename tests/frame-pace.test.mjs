import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

/** A game on a clock the test moves: `frames(n)` gives the tick each of the next frames was shown on. */
function pacedGame(startTick = 0) {
  const clock = {
    tick: startTick,
    async waitMilliseconds() {},
    readTick: () => clock.tick,
    async waitForNextTick(previous) {
      assert.equal(previous, clock.tick);

      return ++clock.tick;
    },
  };
  const shown = [];
  const game = createGame({
    ...STAND_IN_DISPLAY,
    clock,
    randomInteger: () => 0,
    renderer: { render: () => shown.push(clock.tick) },
  });

  return {
    game,
    clock,
    shown,
    async frames(count) {
      const first = shown.length;

      for (let frame = 0; frame < count; frame++) {
        await game.stepStreet();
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

test('the game holds a still picture without composing frames or advancing the stage', async (t) => {
  const { game, shown, clock } = pacedGame();
  const draw = t.mock.method(game, 'drawFrame');
  const update = t.mock.method(game.stage, 'update');
  const passClock = t.mock.method(game.session, 'passClockFrame');

  await game.showImage(game.assets.splash, 1);
  assert.deepEqual(shown, [0]);
  assert.equal(clock.tick, 18);
  assert.equal(draw.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
  assert.equal(passClock.mock.callCount(), 0);
});

test('a held card advances time and sound without moving the street or redrawing the HUD', async (t) => {
  const { game, clock, shown } = pacedGame();
  const hud = t.mock.method(game.hud, 'draw');
  const update = t.mock.method(game.stage, 'update');
  const passClock = t.mock.method(game.session, 'passClockFrame');
  const sound = t.mock.method(game.audio, 'tick');

  game.startSoundTimer();
  game.showCard([{ x: 25, top: 20, text: 'STAGE 1' }]);
  assert.equal(await game.waitFrames(25), 'continue');
  assert.deepEqual(shown, [1]);
  assert.equal(clock.tick, 25);
  assert.equal(hud.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 0);
  assert.equal(passClock.mock.callCount(), 25);
  assert.equal(sound.mock.callCount(), 25);

  game.keyboard.press('Digit1', '1');
  assert.equal(await game.waitFrames(10), 'to-menu');
  assert.equal(clock.tick, 25);
  assert.deepEqual(shown, [1]);
});

test('a clock crossing the frame deadline between the check and the wait costs no extra tick', async () => {
  const { game, clock, shown } = pacedGame();
  const readTick = clock.readTick;
  let reads = 0;

  clock.readTick = () => {
    const tick = readTick();

    // The timer is serviced first, then the frame is checked against tick one.
    if (++reads === 2) {
      clock.tick++;
    }

    return tick;
  };

  clock.waitForNextTick = async (previous) => {
    clock.tick = Math.max(clock.tick, previous + 1);

    return clock.tick;
  };

  await game.stepStreet();
  assert.deepEqual(shown, [1]);
});

test('a stopped game cannot render another picture or restart its loop', async () => {
  const { game, shown, clock } = pacedGame();

  game.stop();
  await game.showImage(game.assets.title, 1);
  await game.stepStreet();
  await game.run();
  assert.deepEqual(shown, []);
  assert.equal(clock.tick, 0);
});
