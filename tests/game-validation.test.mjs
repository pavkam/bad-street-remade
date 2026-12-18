import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

test('game methods keep their own session, input and stop state when passed to a host', () => {
  const first = game({}, testHost().environment);
  const second = game({}, testHost().environment);
  const { newGame, startSession, pollKey, stop } = first;
  const session = newGame(2, 3);

  assert.equal(Object.getPrototypeOf(first), Object.prototype);
  startSession(session);
  first.keyboard.press('KeyX', 'x');
  assert.equal(first.session, session);
  assert.equal(first.street.id, 3);
  assert.equal(second.session.isDemo, true);
  assert.equal(second.pollKey(), undefined);
  assert.equal(pollKey(), 'X');
  stop();
  assert.equal(first.isStopped(), true);
  assert.equal(second.isStopped(), false);
});

test('the game rejects malformed options and ambiguous street ids at construction', () => {
  assert.throws(() => game(null), /Game options/);
  assert.throws(() => game({ streets: {} }), /Streets/);
  assert.throws(() => game({ streets: [] }), /at least one street/);
  assert.throws(() => game({ streets: [{ id: 0 }] }), /Street id/);
  assert.throws(() => game({ streets: [{ id: 3 }, { id: 3 }] }), /Duplicate street id 3/);
  assert.throws(() => game({ families: [null] }), /Unit family/);
  assert.throws(() => game({ artwork: { sprites: {}, hud: new Map() } }), /get\(\)/);
  assert.throws(() => game({ artwork: { sprites: new Map(), hud: {} } }), /HUD.*get\(\)/);
  assert.throws(() => game({ font: [] }), /Font/);
  assert.throws(() => game({ font: { print: 42 } }), /print/);
  assert.throws(() => game({ randomInteger: 2 }), /Random integer source/);
});

test('a supplied host must implement the loop before the game starts', async () => {
  const { environment } = testHost();

  assert.throws(() => game({}, null), /Game host/);
  assert.throws(() => game({}, { ...environment, clock: {} }), /readTick/);
  assert.throws(() => game({}, { ...environment, speaker: null }), /Game speaker/);
  assert.throws(() => game({}, { ...environment, render: null }), /render/);
  assert.throws(() => game({}, { ...environment, yieldInput: 0 }), /yieldInput/);
  assert.throws(() => game({}, { ...environment, onBoundary: true }), /onBoundary/);
  assert.throws(() => game().pollKey(), /without a host/);
  await assert.rejects(game({}, environment).run(), /without its pictures/);
  const artwork = { sprites: new Map() };

  await assert.rejects(game({ artwork }, environment).run(), /splash picture/);
});

test('bad player counts, streets and session handoffs leave the current session alone', () => {
  const current = game();
  const { session, startSession, newGame } = current;

  assert.throws(() => newGame('1'), TypeError);

  for (const count of [0, 1.5, 3, NaN]) {
    assert.throws(() => newGame(count), RangeError);
  }

  assert.throws(() => newGame(1, 0), /Street id/);
  assert.throws(() => newGame(1, 99), /Unknown street 99/);
  assert.throws(() => startSession(null), /Session/);
  const invalid = newGame(1);

  invalid.players[1] = invalid.players[0];
  assert.throws(() => startSession(invalid), /distinct player records/);
  assert.equal(current.session, session);
});

test('invalid waits fail before polling keys or presenting a frame', async () => {
  const { environment, renderer } = testHost();
  const { waitFrames, keyboard } = game({}, environment);

  keyboard.press('Digit1', '1');
  await assert.rejects(waitFrames('1'), TypeError);

  for (const frames of [-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    await assert.rejects(waitFrames(frames), RangeError);
  }

  assert.equal(await waitFrames(0), 'continue');
  assert.equal(keyboard.pendingCount, 1);
  assert.equal(renderer.presented, 0);
});

test('a clock must report whole ticks, advance after a wait and never run backwards', async () => {
  const { clock, environment } = testHost();
  const { startSoundTimer, serviceSoundTimer, showPicture } = game({}, environment);

  clock.tick = 0.5;
  assert.throws(startSoundTimer, /whole tick/);
  clock.tick = 5;
  startSoundTimer();
  clock.tick = 4;
  assert.throws(serviceSoundTimer, /backwards/);
  clock.tick = 5;
  clock.waitForNextTick = async (previous) => previous;
  await assert.rejects(showPicture(STAND_IN_DISPLAY.artwork.splash, 1), /advance/);
});

test('an injected source receives one call per valid bound and must return an integer below it', () => {
  const bounds = [];
  const { randomInteger } = game({
    randomInteger(limit) {
      bounds.push(limit);

      return limit;
    },
  });

  assert.throws(() => randomInteger(0), /Random bound/);
  assert.deepEqual(bounds, []);
  assert.throws(() => randomInteger(7), /Random draw/);
  assert.deepEqual(bounds, [7]);
});

test('a still picture needs a positive duration before presentation', async () => {
  const { environment, renderer } = testHost();
  const { showPicture } = game({}, environment);
  const { splash } = STAND_IN_DISPLAY.artwork;

  await assert.rejects(showPicture(splash, '3'), TypeError);
  await assert.rejects(showPicture(splash, 0), RangeError);
  assert.equal(renderer.presented, 0);
});

test('drawing a text layer without a font fails before presentation', async () => {
  const { environment, renderer } = testHost();
  const current = game({ artwork: STAND_IN_DISPLAY.artwork }, environment);

  current.screenText.show([{ text: 'HELLO', x: 0, top: 0 }]);
  await assert.rejects(current.renderFrame(), /requires a font/);
  assert.equal(renderer.presented, 0);
});
