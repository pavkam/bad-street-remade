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

const ballSheet = poseSheet('basketball', {
  Ball: { anchor: 24, hurt: UNTOUCHABLE, bearing: 8 },
});

/** The thrown ball: it flies on, up and down at random, until it hits or leaves the play area. */
const hits = {
  ball: hit(Impact.Combination, { height: 30, near: 0, far: 32, damage: 4 }),
};
const basketballUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.throwBasketball(),
  };
  const actor = Object.assign(base, {
    starts,

    *throwBasketball(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      const phase = actor.chooseRandomHeightPhase();

      actor.copyPartnerMovementFacing();
      actor.leaveAtScreenEdge();

      do {
        if (actor.isAboveHighRowLimit()) {
          break;
        }

        actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
        yield actor.presentFrame(step(ballSheet.poses.Ball, { unitsPerSecond: 378 }));
      } while (!actor.strike(hits.ball));

      yield actor.remove();
    },
  });

  return actor;
};

/** The ball the basket baller throws. */
export const basketball = companion({
  name: UnitKind.Basketball,
  attributes: { size: UnitSize.Prop },
  poses: ballSheet,
  hits,
  unit: () => basketballUnit,
});
