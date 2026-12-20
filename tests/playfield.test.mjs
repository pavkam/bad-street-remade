import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { camera } from '../dist/playfield/camera.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { unitMotion } from '../dist/playfield/motion.js';
import { playfield } from '../dist/playfield/playfield.js';
import { findStanding, placeUnit } from '../dist/playfield/placement.js';
import { standingOf } from '../dist/units/unit-size.js';
import { image } from '../dist/rendering/index.js';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { bringIn } from './adapters/street-units.mjs';

test('a detached playfield method acts on its own street', () => {
  const first = game();
  const second = game();
  const { enter } = first.playfield;
  const { scrollUnitsLeft } = unitMotion(first.playfield.units, first.playfield.camera);
  const { clear, present, unitOf } = first.playfield.units;

  assert.equal(enter(first.cast.spawns.player), 'spawned');
  const player = first.playfield.units.player;
  const x = player.x;

  scrollUnitsLeft(8);
  assert.equal(player.x, x - 8);
  assert.equal(unitOf(player), present()[0]);
  assert.deepEqual(second.playfield.units.present(), []);
  clear();
  assert.equal(unitOf(player), undefined);
});

test('each pass skips departures and defers arrivals, even when the player arrived last', () => {
  const current = game();
  const first = bringIn(current, 'thug-from-left');
  const second = bringIn(current, 'thug-from-right');
  const player = bringIn(current, 'player');
  const pass = current.playfield.units.inPlay();

  assert.equal(pass.next().value, second);
  current.playfield.units.leave(first.state);
  const bomb = bringIn(current, 'bomb');

  assert.deepEqual([...pass], [player]);
  assert.deepEqual([...current.playfield.units.inPlay()], [bomb, second, player]);
});

test('malformed arrivals and size requests leave the current occupants alone', () => {
  const current = game();
  const bubble = bringIn(current, 'speech-bubble');
  const { spawn } = current.playfield;
  const walker = current.cast.spawns['thug-from-left'];

  assert.throws(() => spawn(null), TypeError);
  assert.throws(() => spawn({ ...walker, role: 'toString' }), RangeError);
  assert.throws(() => spawn({ ...walker, health: '1' }), TypeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 512, facing: 0 } }), RangeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 1, facing: 2 } }), RangeError);
  assert.throws(() => spawn({ ...walker, timeoutMilliseconds: 0 }), RangeError);
  assert.throws(() => spawn(walker, null), TypeError);
  assert.throws(() => placeUnit(current.playfield.units, { size: 'tall', prefer: 2 }), RangeError);
  assert.throws(() => placeUnit(current.playfield.units, { size: 'unknown' }), RangeError);
  assert.deepEqual(current.playfield.units.present(), [bubble]);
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
  const { units } = game().playfield;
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
  assert.throws(() => scenery.draw({ view() {} }, undefined, -0.5), RangeError);
  assert.throws(() => scenery.draw({ view() {} }, undefined, 1.1), RangeError);
  assert.equal(view.worldColumn, 0);
  assert.equal(view.stepUnits, 0);
  assert.equal(scenery.entry, entry);
});

test('playfield services must be callable before any update', () => {
  const current = game();

  assert.throws(() => playfield(null), TypeError);
  assert.throws(() => playfield({}), /restartAt/);
  assert.throws(() => playfield(current.street, {}), /beginFrame/);
  assert.throws(
    () =>
      playfield(current.street, {
        beginFrame() {},
        showImpact() {},
        present() {},
        reachCheckpoint() {},
        randomInteger() {},
      }),
    /award/,
  );
  assert.throws(() => current.playfield.units.admit(null), TypeError);
  assert.throws(() => current.playfield.units.hasPlaceFor('unknown'), RangeError);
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
    clock: new ScriptedClock(),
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

  current.startSession(current.newGame(1));
  const field = current.loadStreet();
  const { step, playTurn, stop, hide, units } = field;

  field.open();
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

  const encounters = t.mock.method(field.encounter, 'advance');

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

test('a restart cancels the suspended script and carries only the shared timing and camera effects', async () => {
  const current = game();
  const first = current.loadStreet();

  first.open();
  const { player } = first.units;
  const { timeoutPrescaler } = first.units;
  const unit = first.units.unitOf(player);

  assert.equal(first.encounter.status, 'yielded');
  assert.equal('spawns' in unit.game, false);
  assert.equal('spawner' in unit.game, false);
  assert.equal('inPlay' in unit.game.play, false);
  assert.equal('spawn' in player, false);
  assert.equal(first.units.origins.get(player), current.cast.spawns.player);
  first.camera.requestShakeAtStreetEdge();
  first.units.opponent = bringIn(current, 'thug-from-right').state;
  first.units.opponentCountdown = 7;

  const second = current.loadStreet();

  assert.equal(first.encounter.status, 'cancelled');
  assert.equal(first.entry, undefined);
  assert.equal(first.units.unitOf(player), undefined);
  await assert.rejects(
    first.playTurn(async () => 'continue'),
    /No street/,
  );
  assert.equal(second.encounter.status, 'ready');
  assert.equal(second.units.timeoutPrescaler, timeoutPrescaler);
  assert.equal(second.units.opponent, undefined);
  assert.equal(second.units.opponentCountdown, 8);
  assert.equal(second.camera.shakeRequested, true);
  assert.equal(second.camera.streetEdgeHeld, true);
  second.open();
  assert.notEqual(second.units.player, player);
  assert.equal(second.stamina(false).opponent, undefined);
  assert.equal(second.units.opponentCountdown, 7);
  assert.equal(second.units.present().length, 1);
  assert.throws(() => second.open(), /already started/);
});
