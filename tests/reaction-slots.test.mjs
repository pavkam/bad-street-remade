import assert from 'node:assert/strict';
import test from 'node:test';
import { actorPoses, SHIPPED_SHEETS } from '../dist/game/actors/sheets.js';
import { poseOf } from '../dist/game/actors/pose-ref.js';
import {
  FIRST_ABSOLUTE_SELECTOR,
  localNumber,
  selectorOfPose,
} from './adapters/recorded/pose-numbers.mjs';
import { EntityKind } from '../dist/game/entities/kinds.js';

// Every sheet that takes part in the shared hit reactions (data/actor-animations/combat.ts) must
// draw the named reaction pose at the slot the reaction uses. A slot is named for the part it plays
// in the reaction; this table records which drawing each sheet puts there. Reordering a sheet fails
// here instead of silently changing every hit reaction.
const reactionPoses = {
  [EntityKind.Mafioso]: {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkStep',
    recoil: 'KneeRaised',
    grounded: 'Grounded',
    reel: 'FallingSeated',
    head: 'Head',
    flinch: 'KnifeLow',
  },
  [EntityKind.BasketBaller]: {
    stance: 'DribbleAtHip',
    walkSecond: 'DribbleRaised',
    walkThird: 'DribbleMid',
    walkFourth: 'DribbleLow',
    recoil: 'Upright',
    grounded: 'Grounded',
    reel: 'SideOn',
    head: 'Head',
    flinch: 'RaisedKnee',
  },
  [EntityKind.Granny]: {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'StepForward',
    walkFourth: 'FeetTogether',
    recoil: 'LeanForward',
    grounded: 'Grounded',
    reel: 'Seated',
    head: 'Head',
    flinch: 'PurseDrawn',
  },
  [EntityKind.Gorilla]: {
    stance: 'KnuckleStand',
    walkSecond: 'WalkBent',
    walkThird: 'WalkTall',
    recoil: 'LeapExtended',
    grounded: 'Grounded',
    reel: 'ArmDrawn',
    head: 'Landing',
  },
  [EntityKind.Bulldog]: {
    stance: 'SitWide',
    walkSecond: 'SitUpright',
    walkThird: 'CrouchWide',
    recoil: 'Leap',
    grounded: 'Grounded',
    reel: 'Bark',
    head: 'FaceFront',
    flinch: 'Hidden',
  },
  [EntityKind.KarateGuy]: {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'ThrowCrouch',
    head: 'Strike',
  },
  [EntityKind.Fatty]: {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
};

// The slot numbers the shared reactions used before sheets declared their roles; the numbers an
// entity keeps (and every recorded game holds) are unchanged.
const RECORDED_SLOTS = {
  stance: 0,
  walkSecond: 1,
  walkThird: 2,
  walkFourth: 3,
  recoil: 4,
  grounded: 5,
  reel: 6,
  head: 8,
  flinch: 9,
};

test('each reacting sheet declares the named pose for every reaction role it has', () => {
  for (const [kind, expected] of Object.entries(reactionPoses)) {
    const { poses, reactions } = actorPoses[kind];

    assert.deepEqual(
      Object.keys(reactions).sort(),
      Object.keys(expected).sort(),
      `${kind}: the roles the sheet declares`,
    );

    for (const [role, poseName] of Object.entries(expected)) {
      assert.equal(reactions[role], poses[poseName], `${kind}: ${role} is ${poseName}`);
      assert.equal(poseOf(role, kind, SHIPPED_SHEETS), poses[poseName], `${kind}: ${role}`);
      assert.equal(localNumber(kind, poseName), RECORDED_SLOTS[role], `${kind}: ${role}`);
    }
  }
});

test('a sheet without a reaction role refuses it', () => {
  assert.throws(
    () => poseOf('walkFourth', EntityKind.Mafioso, SHIPPED_SHEETS),
    /no walkFourth pose/,
  );
});

test('the fight cloud poses the transformed hit shows are mafioso sheet poses above the absolute threshold', () => {
  assert.equal(selectorOfPose(-1, { kind: EntityKind.Mafioso, name: 'FightCloudLimbLeft' }), 90);
  assert.equal(selectorOfPose(-1, { kind: EntityKind.Mafioso, name: 'FightCloudLimbBelow' }), 91);
  assert.equal(selectorOfPose(-1, { kind: EntityKind.Mafioso, name: 'FightCloudLimbRight' }), 92);
  assert.equal(selectorOfPose(-1, { kind: EntityKind.Mafioso, name: 'FightCloudLimbTop' }), 93);
  assert.equal(FIRST_ABSOLUTE_SELECTOR, 90);
});
