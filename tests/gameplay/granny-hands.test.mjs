import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { UnitSize } from '../../dist/units/unit-size.js';
import { liveFight } from '../adapters/live-fight.mjs';

const imageOf = (unit) => unit.drawnPose(unit.state.shownPose)?.image;

test('the granny is without her purse from its first picture in the air until it is gone', async () => {
  const fight = await liveFight({
    playerX: 60,
    facing: Facing.Right,
    cast: [
      {
        preset: 'granny-from-right',
        x: 260,
        facing: Facing.Left,
        *move(granny) {
          yield* granny.projectileAttack();

          for (;;) {
            yield* granny.walk();
          }
        },
      },
    ],
  });
  const [granny] = fight.others;
  let fslammed = 0;
  let back = 0;

  for (let turn = 0; turn < 60 && back < 10; turn++) {
    await fight.turn();

    const purse = fight.field.units.present().find((unit) => unit.state.role === 'granny-purse');
    const inTheAir = purse?.sprite() !== undefined;

    assert.equal(
      /empty-handed$/.test(imageOf(granny)),
      inTheAir,
      `turn ${turn}: ${imageOf(granny)}`,
    );
    fslammed += inTheAir ? 1 : 0;
    back += fslammed > 0 && !inTheAir ? 1 : 0;
  }

  assert.ok(fslammed > 5);
  assert.equal(back, 10);
});

test('the rules see the same granny with and without her purse', async () => {
  const fight = await liveFight({ playerX: 60, facing: Facing.Right });
  const { poses } = fight.game.cast.kinds.granny.poses;

  for (const [name, pose] of Object.entries(poses)) {
    const bare = poses[`${name}EmptyHanded`];

    if (bare) {
      const { anchor, hurt } = pose;

      assert.deepEqual({ anchor: bare.anchor, hurt: bare.hurt }, { anchor, hurt });
    }
  }

  assert.equal(Object.keys(poses).filter((name) => name.endsWith('EmptyHanded')).length, 7);
});

test('the granny is held above the head of the player, not behind it', async () => {
  const fight = await liveFight({
    playerX: 100,
    facing: Facing.Right,
    cast: [{ preset: 'granny-from-right', x: 150, facing: Facing.Left }],
  });
  const [granny] = fight.others;
  let held = 0;

  granny.receiveHit(fight.player, hit(Impact.Lift, { height: 32, near: 0, far: 32 }));
  granny.partnerCommandMatches = () => true;

  for (let turn = 0; turn < 12; turn++) {
    await fight.turn();

    const slammed = granny.state.shownPose.image !== 'granny/recoil-hunched';

    if (!slammed && granny.state.standing.size === UnitSize.Tall) {
      const usual = granny.sprite();
      const lifted = granny.sprite(granny.drawnPose(granny.state.shownPose));

      assert.equal(usual.top - lifted.top, 18);
      assert.equal(usual.left, lifted.left);
      held++;
    }
  }

  assert.ok(held > 3, `held for ${held} turns`);
});
