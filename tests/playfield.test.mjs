import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../dist/game/game.js';
import { camera, streetShake } from '../dist/playfield/camera.js';
import { playfield } from '../dist/playfield/playfield.js';
import { findRoom } from '../dist/playfield/spawner.js';
import { standingOf } from '../dist/units/unit-size.js';
import { image } from '../dist/rendering/index.js';
import { bringIn } from './adapters/street-units.mjs';

test('a detached playfield method acts on its own street', () => {
  const first = game();
  const second = game();
  const { enter, scrollLeft, clear } = first.playfield;
  const { present, unitOf } = first.units;

  assert.equal(enter(first.cast.spawns.player), 'spawned');
  const player = first.units.player;
  const x = player.x;

  scrollLeft(8);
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

test('malformed arrivals and room requests leave the current occupants alone', () => {
  const current = game();
  const bubble = bringIn(current, 'speech-bubble');
  const { spawn, askForRoom } = current.playfield.spawner;
  const walker = current.cast.spawns['mafioso-from-left'];

  assert.throws(() => spawn(null), TypeError);
  assert.throws(() => spawn({ ...walker, role: 'toString' }), RangeError);
  assert.throws(() => spawn({ ...walker, health: '1' }), TypeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 512, facing: 0 } }), RangeError);
  assert.throws(() => spawn({ ...walker, entry: { x: 1, facing: 2 } }), RangeError);
  assert.throws(() => spawn({ ...walker, timeoutMilliseconds: 0 }), RangeError);
  assert.throws(() => spawn(walker, null), TypeError);
  assert.throws(() => askForRoom({ size: 'tall', prefer: 2 }), RangeError);
  assert.throws(() => askForRoom({ size: 'unknown' }), RangeError);
  assert.deepEqual(current.units.present(), [bubble]);
});

test('the room query reports a double-width blocker once and leaves its standing intact', () => {
  const holder = { standing: standingOf('both-places') };
  const request = { size: 'ordinary', prefer: 1 };

  assert.deepEqual(findRoom([holder], request).blockers, [holder]);
  assert.equal(findRoom([holder], request, holder).standing, standingOf('ordinary', 1));
  assert.equal(holder.standing, standingOf('both-places'));
  assert.throws(() => findRoom({}, request), TypeError);
  assert.throws(() => findRoom([null], request), TypeError);

  for (const standing of [
    { size: 'ordinary' },
    { size: 'tall', place: 2 },
    { size: 'bubble', place: 0 },
  ]) {
    assert.throws(() => findRoom([{ standing }], request), RangeError);
  }
});

test('bad camera and scenery arguments fail before changing the view', () => {
  const { scenery, playfield: field } = game();
  const view = camera();
  const { beginPrefill, followPlayer, hasPassedColumn } = view;
  const panorama = image({ width: 1, height: 1, pixels: new Uint32Array(1) });

  scenery.enter(panorama, 0);
  const entry = scenery.entry;

  assert.throws(() => beginPrefill(-1), RangeError);
  assert.throws(() => followPlayer(512), RangeError);
  assert.throws(() => hasPassedColumn('2'), TypeError);
  assert.throws(() => field.scrollLeft(NaN), RangeError);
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
  assert.throws(() => current.playfield.advanceAnimations({}), /leaveRoom/);
  assert.throws(() => current.units.admit(null), TypeError);
  assert.throws(() => current.units.hasPlaceFor('unknown'), RangeError);
});

test('edge shakes coalesce and clearing a request keeps the edge held', () => {
  const { requestShakeAtStreetEdge, releaseStreetEdge, takeShake, clear } = streetShake();

  requestShakeAtStreetEdge();
  clear();
  requestShakeAtStreetEdge();
  assert.equal(takeShake(), false);
  releaseStreetEdge();
  requestShakeAtStreetEdge();
  requestShakeAtStreetEdge();
  assert.equal(takeShake(), true);
  assert.equal(takeShake(), false);
});
