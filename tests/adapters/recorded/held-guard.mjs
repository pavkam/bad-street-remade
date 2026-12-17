// The held guard, which the game no longer has: an enemy hit by the player's guard (Impact.Guard)
// ducked and held. No hit delivered that impact (docs/evidence/removed-actor-routines.md, "The Impact.Guard
// impact and the held guard"), but the yield pins record the routine, so it lives here: the routine
// as it was, over the two roles that named the poses it shows. The poses are the ones the player's own
// numbers reached on each enemy's sheet, often another sheet's.
import { unitPoses } from '../../../dist/units/families.js';
import { recordedPose } from './pose-stand-ins.mjs';
import { UnitKind } from '../../../dist/units/kinds.js';
import { step } from '../../../dist/units/shared/frames.js';

/** Each fighter's duck and ready poses, as the player's guard numbers reached them: [kind, pose]. */
const GUARD_POSES = {
  [UnitKind.Mafioso]: {
    guardDuck: [UnitKind.BasketBaller, 'Grounded'],
    guardReady: [UnitKind.Mafioso, 'KneeRaised'],
  },
  [UnitKind.BasketBaller]: {
    guardDuck: [UnitKind.Granny, 'Hidden'],
    guardReady: [UnitKind.BasketBaller, 'Upright'],
  },
  [UnitKind.Granny]: {
    guardDuck: [UnitKind.Bulldog, 'CrouchWide'],
    guardReady: [UnitKind.Granny, 'LeanForward'],
  },
  [UnitKind.Gorilla]: {
    guardDuck: [UnitKind.KarateGuy, 'Hidden'],
    guardReady: [UnitKind.Gorilla, 'LeapExtended'],
  },
  [UnitKind.Bulldog]: {
    guardDuck: [UnitKind.GrannyPurse, 'Purse'],
    guardReady: [UnitKind.Bulldog, 'Leap'],
  },
  [UnitKind.KarateGuy]: {
    guardDuck: [UnitKind.Fatty, 'BellyStrike'],
    guardReady: [UnitKind.KarateGuy, 'Standing'],
  },
  [UnitKind.Fatty]: {
    guardDuck: [UnitKind.InvisibleScalper, 'BlankH'],
    guardReady: [UnitKind.Fatty, 'StrikeReady'],
  },
};

/** How far the guard ducks back from the strike line before standing ready again. */
const GUARD_SHIFT = 20;

const DUCK = step('guardDuck', { hold: 2 });
const READY = step('guardReady');

/** Gives every fighter's sheet the two roles, so `poseOf` resolves them as it once did. */
for (const [kind, roles] of Object.entries(GUARD_POSES)) {
  for (const [role, [poseKind, name]] of Object.entries(roles)) {
    unitPoses[kind].reactions[role] = recordedPose({ kind: poseKind, name });
  }
}

/** Ducks and holds the guard for as long as the command is unchanged, then refreshes. */
export function* heldGuard(actor) {
  actor.nudge(-GUARD_SHIFT);
  yield actor.presentFrame(DUCK);
  actor.nudge(GUARD_SHIFT);

  do {
    yield actor.presentFrame(READY);
  } while (actor.commandUnchanged());

  yield actor.refresh();
}
