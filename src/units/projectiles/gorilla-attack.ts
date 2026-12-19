import type { UnitFactory } from '../unit.js';
import { projectile } from './projectile.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import type { UnitSequence } from '../unit-script.js';

const attackSheet = poseSheet('gorilla-attack', {
  ArmLevel: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 6 },
  ArmRaised: { anchor: 24, hurt: UNTOUCHABLE },
  Banana: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bearing: 2,
    bottomInset: 20,
    height: 18,
  },
});

/** What the gorilla launches: one swing of the arms, or a banana. */
const hits = {
  banana: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }),
  arms: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }),
};
const gorillaAttackUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.spinBanana(),
    [SpawnBehavior.LinkedAttack]: () => actor.swingGorillaArms(),
  };
  const actor = Object.assign(base, {
    starts,

    *swingGorillaArms(): UnitSequence {
      const { ArmLevel, ArmRaised } = attackSheet.poses;

      actor.setInterruption(Interruption.ByNothing);
      actor.react('always', () => !actor.shouldKeepSwinging(), {
        create: () => actor.vanish(),
      });
      yield actor.presentFrame(step(ArmLevel, { stop: true }));
      actor.strike(hits.arms);
      yield actor.presentFrame(step(ArmLevel, { milliseconds: 111 }));
      yield actor.presentFrame(step(ArmRaised));
      actor.strike(hits.arms);
      yield actor.presentFrame(step(ArmRaised, { milliseconds: 111 }));
      yield actor.remove();
    },

    /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
    *spinBanana(): UnitSequence {
      const spin = step(attackSheet.poses.Banana, { speed: 15 });
      const { banana } = hits;

      actor.setInterruption(Interruption.ByNothing);
      actor.state.doubledLines = false;
      const phase = actor.chooseRandomHeightPhase();

      actor.copyPartnerMovementFacing();
      actor.leaveAtScreenEdge();

      for (;;) {
        if (!actor.isAboveHighRowLimit()) {
          actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
          actor.face('forward');
          yield actor.presentFrame(spin);

          if (!actor.strike(banana) && !actor.isAboveHighRowLimit()) {
            actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
            actor.face('backward');
            yield actor.presentFrame(spin);

            if (!actor.strike(banana)) {
              continue;
            }
          }
        }

        yield actor.remove();

        return;
      }
    },

    shouldKeepSwinging(): boolean {
      return actor.game.shared.armsKeepSwinging || actor.partnerCommandMatches();
    },
  });

  return actor;
};

/** The swing of the gorilla’s arms, and the banana he throws. */
export const gorillaAttack = companion({
  name: UnitKind.GorillaAttack,
  attributes: { size: UnitSize.Prop },
  poses: attackSheet,
  hits,
  unit: () => gorillaAttackUnit,
});
