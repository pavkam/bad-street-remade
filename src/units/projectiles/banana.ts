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

const sheet = poseSheet('banana', {
  Banana: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bearing: 2,
    bottomInset: 20,
    height: 18,
  },
});

const hits = { banana: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }) };
const bananaUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);
  const starts: Starts = { [SpawnBehavior.Default]: () => actor.spinBanana() };
  const actor = Object.assign(base, {
    starts,
    /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
    *spinBanana(): UnitSequence {
      const spin = step(sheet.poses.Banana, { unitsPerSecond: 270 });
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
  });

  return actor;
};

/** The banana travels independently after the gorilla throws it. */
export const banana = companion({
  name: UnitKind.Banana,
  attributes: { size: UnitSize.Prop },
  poses: sheet,
  hits,
  unit: () => bananaUnit,
});
