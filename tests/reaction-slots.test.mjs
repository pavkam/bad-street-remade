import assert from 'node:assert/strict';
import test from 'node:test';
import { unitPoses } from '../dist/units/families.js';
import { unitKinds } from './adapters/shipped.mjs';
import { UnitKind } from './adapters/recorded/kinds.mjs';

// Every sheet that takes part in the shared hit reactions (data/actor-animations/combat.ts) must
// draw the named reaction pose at the slot the reaction uses. A slot is named for the part it plays
// in the reaction; this table records which drawing each sheet puts there. Reordering a sheet fails
// here instead of silently changing every hit reaction.
const reactionPoses = {
  [UnitKind.Thug]: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkFrontFootRaised',
    recoil: 'RecoilKneeRaised',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  [UnitKind.Dribbler]: {
    stance: 'DribbleBallByKnee',
    walkSecond: 'DribbleBallAtWaist',
    walkThird: 'DribbleBallByShin',
    walkFourth: 'DribbleBallOnGround',
    recoil: 'RecoilLeaningBack',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'KnockbackLeaningBack',
    head: 'SlamHeadOnly',
  },
  [UnitKind.Granny]: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkReturnStride',
    walkFourth: 'WalkReturnFeetTogether',
    recoil: 'RecoilHunched',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  [UnitKind.Gorilla]: {
    stance: 'WalkKnucklesDown',
    walkSecond: 'WalkFrontArmDown',
    walkThird: 'WalkRearArmDown',
    recoil: 'JumpArmsBack',
    grounded: 'KnockdownCurled',
    gettingUp: 'GettingUp',
    reel: 'PunchWindup',
    head: 'JumpLanding',
  },
  [UnitKind.Bulldog]: {
    stance: 'HopCrouched',
    walkSecond: 'HopUpright',
    walkThird: 'WalkCrouched',
    recoil: 'LeapingBite',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'BarkMouthOpen',
    head: 'TurnFacingFront',
  },
  [UnitKind.BlackBelt]: {
    stance: 'RollSideways',
    walkSecond: 'RollHeadDown',
    walkThird: 'RollFeetForward',
    recoil: 'GuardFistsRaised',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'RollKneesTucked',
    head: 'PunchWindup',
  },
  [UnitKind.Bruiser]: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkFrontFootRaised',
    recoil: 'BellyChargeWindup',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'BellyChargeImpact',
  },
};

test('each reacting sheet declares the named pose for every reaction role it has', () => {
  for (const [kind, expected] of Object.entries(reactionPoses)) {
    const { poses, reactions } = unitPoses[kind];

    assert.deepEqual(
      Object.keys(reactions).sort(),
      Object.keys(expected).sort(),
      `${kind}: the roles the sheet declares`,
    );

    for (const [role, poseName] of Object.entries(expected)) {
      assert.equal(reactions[role], poses[poseName], `${kind}: ${role} is ${poseName}`);
      assert.equal(unitKinds[kind].pose(role), poses[poseName], `${kind}: ${role}`);
    }
  }
});

test('a sheet without a reaction role refuses it', () => {
  assert.throws(() => unitKinds[UnitKind.Thug].pose('walkFourth'), /no walkFourth pose/);
});
