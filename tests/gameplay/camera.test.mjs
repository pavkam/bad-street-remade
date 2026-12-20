import assert from 'node:assert/strict';
import test from 'node:test';
import { camera } from '../../dist/playfield/camera.js';
import { game } from '../../dist/game/game.js';
import { STAND_IN_DISPLAY } from '../adapters/stand-in-artwork.mjs';
import { testHost } from '../../dist/testing/test-host.js';

test('prefill reveals one whole view before following the player from the restart column', () => {
  const view = camera();

  view.atRest();
  view.beginPrefill(24);
  assert.equal(view.view.left, -128);

  for (let column = 24; column < 64; column++) {
    assert.equal(view.worldColumn, column);
    assert.equal(view.isEntering(), true);
    assert.equal(view.advance(), 8);
  }

  assert.equal(view.isEntering(), false);
  assert.equal(view.view.left, 192);
  assert.equal(view.hasPassedColumn(63), true);
  assert.equal(view.hasPassedColumn(64), false);

  view.atRest();
  assert.equal(view.worldColumn, 0);
  assert.equal(view.advance(), 0);
  assert.equal(view.phaseUnits, 7);
});

test('partial movement crosses each column once and carries the unused distance', () => {
  const view = camera();

  view.atRest();

  for (const [step, column, phase] of [
    [5, 0, 2],
    [0, 0, 2],
    [4, 1, 6],
    [6, 1, 0],
    [1, 2, 7],
  ]) {
    view.stepUnits = step;
    assert.equal(view.advance(), step);
    assert.equal(view.worldColumn, column);
    assert.equal(view.phaseUnits, phase);
  }
});

test('follow alternates travel and rest and releases each speed below its own threshold', () => {
  const view = camera();

  view.atRest();
  const still = 0;
  const walk = 1;
  const run = 2;

  for (const [x, speed, travel] of [
    [189, still, 0],
    [190, walk, 8],
    [188, walk, 0],
    [187, still, 0],
    [204, walk, 8],
    [205, run, 0],
    [203, run, 8],
    [202, walk, 0],
    [187, still, 0],
    [256, run, 8],
    [100, walk, 0],
    [100, still, 0],
  ]) {
    view.followPlayer(x);
    assert.equal(view.follow, speed, `follow at x=${x}`);
    assert.equal(view.advance(), travel, `travel at x=${x}`);
  }

  assert.equal(view.worldColumn, 4);
});

test('a jump leaves room for an impact and resets with the street', async () => {
  const view = camera();

  view.followPlayer(100, 24);
  assert.equal(view.view.top, -12);
  assert.throws(() => view.followPlayer(100, -1), RangeError);
  assert.equal(view.view.top, -12);
  view.followPlayer(100, 42);
  assert.equal(view.view.top, -16);
  view.requestShake();
  await view.shake(() => assert.equal(view.view.top, -20));
  assert.equal(view.view.top, -16);
  view.atRest();
  assert.equal(view.view.top, 0);
});

for (const [move, keys, expected] of [
  ['standing jump', ['ArrowUp'], [0, 1, 8, 12, 13, 14, 14, 13, 12, 8, 1, 0]],
  ['running jump', ['ArrowUp', 'ArrowRight'], [0, 1, 8, 12, 13, 14, 14, 13, 12, 8, 1, 0]],
  // The collision origin drops during the kick. The camera should stay up.
  ['jump kick', ['ArrowUp', 'Enter'], [0, 12, 16, 16, 16, 16, 16, 16, 16, 16, 16, 12, 0]],
]) {
  test(`the camera follows a ${move} through landing`, async () => {
    const current = game({ ...testHost(), ...STAND_IN_DISPLAY });

    current.startSession(current.newGame(1, 4));
    const field = current.loadStreet();
    const turn = () => field.playTurn(async () => 'continue');

    field.open();

    while (field.entering) {
      await field.step();
    }

    await turn();
    const start = field.units.player.x;

    for (const key of keys) {
      current.keyboard.press(key);
    }

    for (const [step, rows] of expected.entries()) {
      await turn();
      assert.equal(field.camera.view.top, 0 - rows, `step ${step}`);
    }

    assert.equal(field.units.player.x > start, move !== 'standing jump');
  });
}

test('multiple requests shake one presentation without changing scroll or losing the next request', async () => {
  const view = camera();

  view.atRest();
  view.beginPrefill(53);
  view.advance();
  const before = view.view;
  const shown = [];
  const show = () => shown.push(view.view.top);

  await view.shake(show);
  view.requestShake();
  view.requestShake();
  await view.shake(async () => {
    await Promise.resolve();
    assert.equal(view.shaken, true);
    assert.equal(view.shakeRequested, false);
    assert.deepEqual(view.view, { ...before, top: -4 });
    show();
    view.requestShake();
  });
  assert.equal(view.shaken, false);
  assert.deepEqual(view.view, before);
  assert.equal(view.phaseUnits, 7);
  assert.equal(view.stepUnits, 8);
  assert.equal(view.shakeRequested, true);
  await view.shake(show);
  await view.shake(show);
  assert.deepEqual(shown, [-4, -4]);
});

test('an edge shakes once per contact and does not suppress independent impacts', async () => {
  const view = camera();
  const shown = [];
  const show = () => shown.push(view.view.top);

  view.requestShakeAtStreetEdge();
  await view.shake(show);
  assert.equal(view.streetEdgeHeld, true);
  view.requestShakeAtStreetEdge();
  await view.shake(show);
  assert.deepEqual(shown, [-4]);
  view.requestShake();
  await view.shake(show);
  assert.deepEqual(shown, [-4, -4]);
  view.releaseStreetEdge();
  view.requestShakeAtStreetEdge();
  await view.shake(show);
  assert.deepEqual(shown, [-4, -4, -4]);
  view.releaseStreetEdge();
  view.holdStreetEdge();
  view.requestShakeAtStreetEdge();
  assert.equal(view.shakeRequested, false);
});

test('cancellation and a rejected presentation both leave the camera steady', async () => {
  const view = camera();

  view.requestShake();
  view.cancelShake();
  await view.shake(() => assert.fail('cancelled shake was shown'));
  view.requestShake();
  await assert.rejects(
    view.shake(async () => {
      assert.equal(view.view.top, -4);

      throw new Error('presentation failed');
    }),
    /presentation failed/,
  );
  assert.equal(view.shaken, false);
  assert.equal(view.shakeRequested, false);
  assert.equal(view.view.top, 0);
});
