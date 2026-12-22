import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../dist/timing.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { startCast } from './adapters/play-stage.mjs';

// What each of them throws or drops, the move that does it (none: his own approach), what the dice say,
// and the picture in which the thrower still holds it as it is let go, if there is one.
const launches = [
  { preset: 'dribbler', kind: 'basketball', dice: 0 },
  {
    preset: 'granny-from-right',
    kind: 'granny-purse',
    move: 'projectileAttack',
    dice: 0,
    heldIn: 'granny/purse-swing-back',
  },
  { preset: 'gorilla', kind: 'banana', move: 'jumpAttack', dice: 0 },
  { preset: 'shorty', kind: 'bomb', dice: 0 },
  { preset: 'shorty', kind: 'flying-heart', dice: 0.99 },
];

/** One turn in the order of the game: the picture is taken once everyone has moved, before the next actions. */
function turn(stage, picture) {
  const { units } = stage.game.playfield;

  stage.motion.update();
  picture();
  units.advanceAnimations();
  units.showSelectedPoses();
  units.unitsMovedSincePicture = true;
  units.prepareActions();
}

/** The most units a thrown thing may be drawn away from its last place after one update. */
const FASTEST_STEP = 24;
const FASTEST_FALL = 18;

for (const { preset, kind, move, dice, heldIn } of launches) {
  test(`the ${kind} is in sight as soon as it has left the hand, and moves on from there`, () => {
    const stage = startCast({
      playerX: 60,
      cast: [{ preset, x: 200 }],
      random: (limit) => Math.floor(dice * limit),
    });
    const { units } = stage.game.playfield;
    const thrower = units.present()[1];
    const updates = [];

    if (move) {
      thrower.beginBehavior({ create: () => thrower[move]() });
    }

    for (let i = 0; i < simulationSteps(6000) && updates.length < 5; i++) {
      turn(stage, () => {
        if (stage.present(kind)) {
          updates.push({
            thrower: thrower.sprite().image,
            prop: units.unitOf(stage.first(kind)).sprite(),
          });
        }
      });
    }

    assert.equal(updates.length, 5, `the ${preset} let go of a ${kind}`);

    if (heldIn) {
      const [release] = updates.splice(0, 1);

      assert.equal(release.thrower, heldIn);
      assert.equal(release.prop, undefined, 'it is not in the hand and in the air at once');
    }

    assert.ok(updates[0].prop?.image, 'it is in sight at once');

    for (const [i, { prop }] of updates.entries()) {
      const last = updates[Math.max(0, i - 1)].prop;
      const step = Math.abs(prop.left - last.left);
      const fall = Math.abs(prop.bottom - last.bottom);

      assert.equal(prop.verticalScale, last.verticalScale, `its size in update ${i}`);
      assert.ok(step <= FASTEST_STEP, `it moved ${step} units along in update ${i}`);
      assert.ok(fall <= FASTEST_FALL, `it moved ${fall} units up or down in update ${i}`);
    }
  });
}

/** The most units a bubble drifts up in one update. */
const DRIFT = 2;

for (const [picture, behavior] of [
  ['granny/bubble-brute', SpawnBehavior.Default],
  ['granny/bubble-exclamation', SpawnBehavior.ExclamationBubble],
  ['bulldog/bubble-nice-dog', SpawnBehavior.NiceDogBubble],
]) {
  test(`${picture} comes up over the street with its own words from the first`, () => {
    const stage = startCast({ playerX: 100, cast: [{ preset: 'granny-from-right', x: 200 }] });
    const { units } = stage.game.playfield;
    const speaker = units.present()[1];
    const drawn = [];

    speaker.launch({
      kind: 'speech-bubble',
      behavior,
      xOffset: 0,
      yOffset: -1,
      inheritFacing: false,
    });
    units.prepareActions();

    for (let i = 0; i < 4; i++) {
      turn(stage, () => {
        const bubble = units.unitOf(stage.first('speech-bubble')).sprite();

        if (bubble) {
          drawn.push(bubble);
        }
      });
    }

    assert.ok(drawn.length >= 3, 'it is in sight');

    for (const [i, bubble] of drawn.entries()) {
      const last = drawn[Math.max(0, i - 1)];

      assert.equal(bubble.image, picture);
      assert.ok(
        Math.abs(bubble.top - last.top) <= DRIFT,
        `it jumped from ${last.top} to ${bubble.top}`,
      );
      assert.equal(bubble.left, last.left);
    }
  });
}

test('a bomb bursts with the bang and is not seen whole again', () => {
  const stage = startCast({ playerX: 60, cast: [{ preset: 'shorty', x: 200 }] });
  const { camera, units } = stage.game.playfield;
  const drawn = [];

  for (let i = 0; i < simulationSteps(9000); i++) {
    // The bang asks for a shake, which shows in the next picture.
    const bang = camera.shakeRequested;

    turn(stage, () => {
      if (bang && stage.present('bomb')) {
        drawn.push(units.unitOf(stage.first('bomb')).sprite().image);
      }
    });
  }

  assert.deepEqual(drawn, Array(simulationSteps(278)).fill('shorty/bomb-explosion'));
});
