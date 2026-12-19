import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

test('game methods keep their own session, input and stop state when passed to a host', () => {
  const first = game(testHost());
  const second = game(testHost());
  const { newGame, startSession, pollKey, stop } = first;
  const session = newGame(2, 2);

  assert.equal(Object.getPrototypeOf(first), Object.prototype);
  startSession(session);
  first.keyboard.press('KeyX', 'x');
  assert.equal(first.session, session);
  assert.equal(first.street, first.streets[2]);
  assert.equal(second.session.isDemo, true);
  assert.equal(second.pollKey(), undefined);
  assert.equal(pollKey(), 'X');
  stop();
  assert.equal(first.isStopped(), true);
  assert.equal(second.isStopped(), false);
});

test('the game rejects malformed options and malformed streets at construction', () => {
  assert.throws(() => game(null), /options must/);
  assert.throws(() => game({ streets: {} }), /streets must/);
  assert.throws(() => game({ streets: [] }), /at least one street/);
  assert.throws(() => game({ streets: [{}] }), /street must implement restartAt/);
  assert.throws(() => game({ nextStreetIndex: 1 }), /nextStreetIndex must/);
  assert.throws(() => game({ families: [null] }), /family must/);
  assert.throws(() => game({ artwork: { sprites: {}, hud: new Map() } }), /get\(\)/);
  assert.throws(
    () => game({ artwork: { sprites: new Map(), hud: {} } }),
    /artwork\.hud must implement get\(\)/,
  );
  assert.throws(() => game({ font: [] }), /Font/);
  assert.throws(() => game({ font: { print: 42 } }), /print/);
  assert.throws(() => game({ randomInteger: 2 }), /Random integer source/);
});

test('the game checks each supplied service independently', async () => {
  const { clock, renderer, speaker } = testHost();

  assert.throws(() => game({ clock: null }), /clock must/);
  assert.throws(() => game({ clock: {} }), /readMilliseconds/);
  assert.throws(() => game({ clock: { readMilliseconds() {} } }), /waitUntil/);
  assert.throws(
    () => game({ clock: { readMilliseconds() {}, waitUntil() {} } }),
    /waitMilliseconds/,
  );
  assert.throws(
    () => game({ clock: Object.assign(Object.create(clock), { readMilliseconds: 1 }) }),
    /readMilliseconds/,
  );
  assert.throws(() => game({ speaker: null }), /output must/);
  assert.throws(() => game({ speaker: {} }), /playTones/);
  assert.throws(() => game({ renderer: {} }), /implement render/);
  assert.throws(() => game({ onBoundary: true }), /onBoundary/);
  assert.throws(() => game().pollKey(), /without a clock/);
  await assert.rejects(game({ clock, renderer }).run(), /without its pictures/);
  await assert.rejects(game({ ...STAND_IN_DISPLAY, renderer }).run(), /requires a clock/);
  await assert.rejects(game({ ...STAND_IN_DISPLAY, clock }).run(), /requires a renderer/);
  const artwork = { sprites: new Map() };

  await assert.rejects(game({ artwork, clock, renderer }).run(), /splash picture/);
  const pictures = { ...STAND_IN_DISPLAY.artwork, scores: undefined };

  await assert.rejects(
    game({ artwork: pictures, clock, renderer }).run(),
    /high scores need a backdrop/,
  );
  assert.equal(renderer.presented, 0);

  const current = game({ clock, speaker });

  assert.equal(current.clock, clock);
  current.keyboard.press('F1');
  current.pollKey();
  assert.deepEqual(speaker.requests, [{ tick: 0, kind: 'silence' }]);
});

test('bad player counts, streets and session handoffs leave the current session alone', () => {
  const current = game();
  const { session, startSession, newGame } = current;

  assert.throws(() => newGame('1'), TypeError);

  for (const count of [0, 1.5, 3, NaN]) {
    assert.throws(() => newGame(count), RangeError);
  }

  assert.throws(() => newGame(1, -1), /streetIndex must/);
  assert.throws(() => newGame(1, 99), /streetIndex must/);
  assert.throws(() => startSession(null), /session must/);
  const invalid = newGame(1);

  invalid.players[1] = invalid.players[0];
  assert.throws(() => startSession(invalid), /distinct player records/);
  assert.equal(current.session, session);
});

test('invalid waits fail before polling keys or presenting a frame', async () => {
  const host = testHost();
  const { renderer } = host;
  const { wait, keyboard } = game(host);

  keyboard.press('Digit1', '1');
  await assert.rejects(wait('1'), TypeError);

  for (const milliseconds of [-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    await assert.rejects(wait(milliseconds), RangeError);
  }

  assert.equal(await wait(0), 'continue');
  assert.equal(keyboard.pendingCount, 1);
  assert.equal(renderer.presented, 0);
});

test('a clock must report whole ticks, advance after a wait and never run backwards', async () => {
  const host = testHost();
  const { clock } = host;
  const { startSoundTimer, serviceSoundTimer, showImage } = game(host);

  clock.tick = -1;
  assert.throws(startSoundTimer, /elapsed time/);
  clock.tick = 5;
  startSoundTimer();
  clock.tick = 4;
  assert.throws(serviceSoundTimer, /backwards/);
  clock.tick = 5;
  clock.waitUntil = async () => clock.readMilliseconds();
  await assert.rejects(showImage(STAND_IN_DISPLAY.artwork.splash, 1), /advance/);
});

test('an injected source receives one call per valid bound and must return an integer below it', () => {
  const bounds = [];
  const { randomInteger } = game({
    randomInteger(limit) {
      bounds.push(limit);

      return limit;
    },
  });

  assert.throws(() => randomInteger(0), /limit must/);
  assert.deepEqual(bounds, []);
  assert.throws(() => randomInteger(7), /Random draw/);
  assert.deepEqual(bounds, [7]);
});

test('a still picture needs a positive duration before presentation', async () => {
  const host = testHost();
  const { renderer } = host;
  const { showImage } = game(host);
  const { splash } = STAND_IN_DISPLAY.artwork;

  await assert.rejects(showImage(splash, '3'), TypeError);
  await assert.rejects(showImage(splash, 0), RangeError);
  assert.equal(renderer.presented, 0);
});

test('drawing text without a font fails before presentation', async () => {
  const host = testHost();
  const { renderer } = host;
  const current = game({ artwork: STAND_IN_DISPLAY.artwork, ...host });

  current.showCard([{ text: 'HELLO', x: 0, top: 0 }]);
  await assert.rejects(current.waitFrame(), /requires a font/);
  assert.equal(renderer.presented, 0);
});
