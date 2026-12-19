import { unitMotion } from '../dist/playfield/motion.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { BoundaryMode, Facing } from '../dist/units/facing.js';

// An opponent off screen remembers the side of the street it left through, whatever happens to its
// boundary mode meanwhile (the mode is cleared and set again by attacks and reactions): coming back
// from the other side then sends it round to the re-entry point. The side is kept apart from the mode.
const LEFT_HALF_OFFSCREEN = 300;
const RIGHT_HALF_OFFSCREEN = 450;

function opponent() {
  const { game, unit } = actorFixture('mafioso-from-right');

  return { game, actor: unit.state };
}

test('the side an opponent left by survives changes of its boundary mode', () => {
  const { game, actor } = opponent();

  actor.boundaryMode = BoundaryMode.Returning;
  actor.x = LEFT_HALF_OFFSCREEN;
  unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing();
  assert.equal(actor.offscreenSide, 'left');

  for (const mode of [BoundaryMode.Free, BoundaryMode.KeptInside, BoundaryMode.Returning]) {
    actor.boundaryMode = mode;
    actor.x = LEFT_HALF_OFFSCREEN;
    unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing();
    assert.equal(actor.offscreenSide, 'left', `still remembered in mode ${mode}`);
  }

  actor.x = RIGHT_HALF_OFFSCREEN;
  unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing();
  assert.notEqual(actor.x, RIGHT_HALF_OFFSCREEN, 'it came back from the other side and re-entered');
});

test('the side is forgotten once the opponent is on screen again', () => {
  const { game, actor } = opponent();

  actor.x = LEFT_HALF_OFFSCREEN;
  unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing();
  actor.x = 100;
  unitMotion(game.playfield.units, game.playfield.camera).advanceHorizontalMotionAndFacing();
  assert.equal(actor.offscreenSide, undefined);
});

test('crossing the offscreen split returns a unit on the opposite edge facing inward', () => {
  for (const [from, to, destination, facing] of [
    [389, 390, 346, Facing.Left],
    [390, 389, 434, Facing.Right],
  ]) {
    const { game, actor } = opponent();
    const { advanceHorizontalMotionAndFacing } = unitMotion(
      game.playfield.units,
      game.playfield.camera,
    );

    actor.boundaryMode = BoundaryMode.Free;
    actor.x = from;
    advanceHorizontalMotionAndFacing();
    actor.x = to;
    actor.motion.speed = 128;
    actor.motion.fraction = 10;
    advanceHorizontalMotionAndFacing();
    assert.equal(actor.x, destination);
    assert.equal(actor.facing, facing);
    assert.equal(actor.motion.speed, 0);
    assert.equal(actor.motion.fraction, 0);
  }
});

test('a scroll wraps an attack anchor on its page while its owner wraps on the whole ring', () => {
  const { game, actor } = opponent();

  actor.x = 2;
  actor.blow.strikerAnchorX = 2;
  unitMotion(game.playfield.units, game.playfield.camera).scrollUnitsLeft(8);
  assert.equal(actor.x, 506);
  assert.equal(actor.blow.strikerAnchorX, 250);
});
