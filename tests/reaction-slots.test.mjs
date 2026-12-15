import assert from 'node:assert/strict';
import test from 'node:test';
import {
  absoluteSelector,
  actorPoses,
  FIRST_ABSOLUTE_SELECTOR,
  ReactionSlot,
} from '../dist/game/actors/sheets.js';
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
    flinch: 'Blank',
  },
  [EntityKind.KarateGuy]: {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'Followup',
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

test('each reacting sheet draws its named pose at every reaction slot it has', () => {
  for (const [kind, expected] of Object.entries(reactionPoses)) {
    const frames = actorPoses[kind].frames;

    for (const [slotName, poseName] of Object.entries(expected)) {
      assert.equal(
        frames[poseName],
        ReactionSlot[slotName],
        `${kind}: ${poseName} must sit at the ${slotName} slot`,
      );
    }
  }
});

test('the curled poses the transformed hit shows are mafioso sheet poses above the absolute threshold', () => {
  assert.equal(absoluteSelector(EntityKind.Mafioso, 'CurledForward'), 90);
  assert.equal(absoluteSelector(EntityKind.Mafioso, 'CurledSide'), 91);
  assert.equal(absoluteSelector(EntityKind.Mafioso, 'CurledBack'), 92);
  assert.equal(absoluteSelector(EntityKind.Mafioso, 'CurledLow'), 93);
  assert.equal(FIRST_ABSOLUTE_SELECTOR, 90);
});
