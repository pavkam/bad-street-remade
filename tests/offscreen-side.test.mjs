import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { BoundaryMode } from '../dist/units/facing.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// An opponent off screen remembers the side of the street it left through, whatever happens to its
// boundary mode meanwhile (the mode is cleared and set again by attacks and reactions): coming back
// from the other side then sends it round to the re-entry point. The side is kept apart from the mode.
const LEFT_HALF_OFFSCREEN = 300;
const RIGHT_HALF_OFFSCREEN = 450;

function opponent() {
  const { game } = actorFixture(SpawnPreset.MafiosoFromRight);

  return { game, actor: game.slots.items[1] };
}

test('the side an opponent left by survives changes of its boundary mode', () => {
  const { game, actor } = opponent();

  actor.boundaryMode = BoundaryMode.Returning;
  actor.x = LEFT_HALF_OFFSCREEN;
  game.playfield.motion.advanceHorizontalMotionAndFacing();
  assert.equal(actor.offscreenSide, 'left');

  for (const mode of [BoundaryMode.Free, BoundaryMode.KeptInside, BoundaryMode.Returning]) {
    actor.boundaryMode = mode;
    actor.x = LEFT_HALF_OFFSCREEN;
    game.playfield.motion.advanceHorizontalMotionAndFacing();
    assert.equal(actor.offscreenSide, 'left', `still remembered in mode ${mode}`);
  }

  actor.x = RIGHT_HALF_OFFSCREEN;
  game.playfield.motion.advanceHorizontalMotionAndFacing();
  assert.notEqual(actor.x, RIGHT_HALF_OFFSCREEN, 'it came back from the other side and re-entered');
});

test('the side is forgotten once the opponent is on screen again', () => {
  const { game, actor } = opponent();

  actor.x = LEFT_HALF_OFFSCREEN;
  game.playfield.motion.advanceHorizontalMotionAndFacing();
  actor.x = 100;
  game.playfield.motion.advanceHorizontalMotionAndFacing();
  assert.equal(actor.offscreenSide, undefined);
});
