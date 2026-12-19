import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { camera } from '../dist/playfield/camera.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { unitMotion } from '../dist/playfield/motion.js';
import { playfield } from '../dist/playfield/playfield.js';
import { findStanding, placeUnit } from '../dist/playfield/spawner.js';
import { standingOf } from '../dist/units/unit-size.js';
import { image } from '../dist/rendering/index.js';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { replayClock } from './replays/clock.mjs';
import { bringIn } from './adapters/street-units.mjs';

test('a detached playfield method acts on its own street', () => {
  const first = game();
  const second = game();
  const { enter } = first.playfield.spawner;
  const { scrollUnitsLeft } = unitMotion(first.units, first.playfield.camera);
  const { clear, present, unitOf } = first.units;

  assert.equal(enter(first.cast.spawns.player), 'spawned');
  const player = first.units.player;
  const x = player.x;

  scrollUnitsLeft(8);
  assert.equal(player.x, x - 8);
  assert.equal(unitOf(player), present()[0]);
  assert.deepEqual(second.units.present(), []);
  clear();
  assert.equal(unitOf(player), undefined);
});

test('each pass skips departures and defers arrivals, even when the player arrived last', () => {
  const current = game();
  const first = bringIn(current, 'mafioso-from-left');
  const second = bringIn(current, 'mafioso-from-right');
  const player = bringIn(current, 'player');
  const pass = current.units.inPlay();

  assert.equal(pass.next().value, second);
  current.units.leave(first.state);
  const bomb = bringIn(current, 'bomb');

  assert.deepEqual([...pass], [player]);
  assert.deepEqual([...current.units.inPlay()], [bomb, second, player]);
});

test('malformed arrivals and size requests leave the current occupants alone', () => {
  const current = game();
  const bubble = bringIn(current, 'speech-bubble');
  const { spawn } = current.playfield.spawner;
  const walker = current.cast.spawns['mafioso-from-left'];

  assert.throws(() => spawn(null), TypeError);
  assert.throws(() => spawn({ ...walker, role: 'toString' }), RangeError);
  assert.throws(() => spawn({ ...walker, health: '1' }), TypeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 512, facing: 0 } }), RangeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 1, facing: 2 } }), RangeError);
  assert.throws(() => spawn({ ...walker, timeoutMilliseconds: 0 }), RangeError);
  assert.throws(() => spawn(walker, null), TypeError);
  assert.throws(() => placeUnit(current.units, { size: 'tall', prefer: 2 }), RangeError);
  assert.throws(() => placeUnit(current.units, { size: 'unknown' }), RangeError);
  assert.deepEqual(current.units.present(), [bubble]);
});

test('the placement check reports a double-width blocker once and leaves its standing intact', () => {
  const holder = { standing: standingOf('both-places') };
  const request = { size: 'ordinary', prefer: 1 };

  assert.deepEqual(findStanding([holder], request).blockers, [holder]);
  assert.equal(findStanding([holder], request, holder).standing, standingOf('ordinary', 1));
  assert.equal(holder.standing, standingOf('both-places'));
  assert.throws(() => findStanding({}, request), TypeError);
  assert.throws(() => findStanding([null], request), TypeError);

  for (const standing of [
    { size: 'ordinary' },
    { size: 'tall', place: 2 },
    { size: 'bubble', place: 0 },
  ]) {
    assert.throws(() => findStanding([{ standing }], request), RangeError);
  }
});

test('bad camera and scenery arguments fail before changing the view', () => {
  const { units } = game();
  const view = camera();
  const scenery = streetScenery({ camera: view, units, pictures: new Map() });
  const { beginPrefill, followPlayer, hasPassedColumn } = view;
  const panorama = image({ width: 1, height: 1, pixels: new Uint32Array(1) });

  scenery.enter(panorama, 0);
  const entry = scenery.entry;

  assert.throws(() => beginPrefill(-1), RangeError);
  assert.throws(() => followPlayer(512), RangeError);
  assert.throws(() => hasPassedColumn('2'), TypeError);
  assert.throws(() => unitMotion(units, view).scrollUnitsLeft(NaN), RangeError);
  assert.throws(() => scenery.enter(panorama, -1), RangeError);
  assert.throws(() => scenery.enter({}, 0), TypeError);
  assert.throws(() => scenery.draw({}), TypeError);
  assert.equal(view.worldColumn, 0);
  assert.equal(view.stepUnits, 0);
  assert.equal(scenery.entry, entry);
});

test('playfield services must be callable before any update', () => {
  const current = game();

  assert.throws(() => playfield(null), TypeError);
  assert.throws(() => playfield({}), /fastMomentum/);
  assert.throws(() => current.units.advanceAnimations({}), /redrawLives/);
  assert.throws(() => current.units.admit(null), TypeError);
  assert.throws(() => current.units.hasPlaceFor('unknown'), RangeError);
});

test('the camera coalesces impacts and restores the view if presentation fails', async () => {
  const view = camera();
  const { requestShakeAtStreetEdge, releaseStreetEdge, shake, cancelShake } = view;

  requestShakeAtStreetEdge();
  cancelShake();
  requestShakeAtStreetEdge();
  assert.equal(view.shakeRequested, false);
  releaseStreetEdge();
  requestShakeAtStreetEdge();
  requestShakeAtStreetEdge();
  await assert.rejects(
    shake(async () => {
      assert.equal(view.shaken, true);
      assert.equal(view.shakeRequested, false);

      throw new Error('interrupted');
    }),
    /interrupted/,
  );
  assert.equal(view.shaken, false);
  await shake(async () => assert.fail('an impact was shown twice'));
});

test('one turn handles arrivals, session checks, presentation and the next actions in order', async (t) => {
  const events = [];
  const current = game({
    ...STAND_IN_DISPLAY,
    clock: replayClock(),
    renderer: {
      render() {
        events.push('present');
      },
    },
    randomInteger: () => 0,
    onBoundary(name) {
      events.push(name);
    },
  });
  const { playfield: field, stage, units } = current;
  const { step, playTurn, stop, hide } = field;

  current.startSession(current.newGame(1));
  stage.open();
  const animate = t.mock.method(units, 'advanceAnimations');
  const prepare = t.mock.method(units, 'prepareActions');

  await assert.rejects(playTurn(null), TypeError);
  await assert.rejects(
    playTurn(async () => 'continue'),
    /opening/,
  );
  await assert.rejects(step({}), TypeError);

  for (let column = 0; column < PREFILL_COLUMNS; column++) {
    assert.equal(field.entering, true);
    await step();
  }

  assert.equal(field.entering, false);
  assert.equal(field.camera.stepUnits, 0);
  assert.equal(animate.mock.callCount(), 0);
  assert.equal(prepare.mock.callCount(), 0);

  const encounters = t.mock.method(stage, 'advanceEncounters');

  events.length = 0;
  assert.equal(
    await playTurn(async () => {
      assert.equal(encounters.mock.callCount(), 1);
      events.push('checked');

      return 'continue';
    }),
    'continue',
  );
  assert.deepEqual(events, [
    'checked',
    'frame.before',
    'present',
    'frame.after',
    'stage.frame.after',
  ]);
  assert.equal(animate.mock.callCount(), 1);
  assert.equal(prepare.mock.callCount(), 1);

  events.length = 0;
  assert.equal(await playTurn(async () => 'restart-stage'), 'restart-stage');
  assert.equal(encounters.mock.callCount(), 2);
  assert.deepEqual(events, []);
  assert.equal(animate.mock.callCount(), 1);
  assert.equal(prepare.mock.callCount(), 1);

  field.camera.requestShake();
  units.player.motion.framesLeft = 3;
  stop();
  assert.equal(field.camera.shakeRequested, false);
  assert.equal(field.camera.streetEdgeHeld, true);
  assert.equal(units.player.motion.framesLeft, 0);
  hide();
  assert.equal(field.entry, undefined);
  assert.deepEqual(units.present(), []);
  await assert.rejects(
    playTurn(async () => 'continue'),
    /No street/,
  );
});
