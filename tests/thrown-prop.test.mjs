import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../dist/timing.js';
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
      // The order of a real turn: the picture is taken once everyone has moved, before the next actions.
      stage.motion.update();

      if (stage.present(kind)) {
        updates.push({
          thrower: thrower.sprite().image,
          prop: units.unitOf(stage.first(kind)).sprite(),
        });
      }

      units.advanceAnimations();
      units.showSelectedPoses();
      units.unitsMovedSincePicture = true;
      units.prepareActions();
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
