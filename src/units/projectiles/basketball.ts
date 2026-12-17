import { Projectile } from './projectile.js';
import { Impact } from '../../combat/impact.js';
import { SpawnBehavior } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import type { Starts, UnitSequence } from '../unit.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit, InteractionId } from '../../combat/hits.js';

const ballSheet = poseSheet('basketball', {
  Ball: { anchor: 24, hurt: UNTOUCHABLE, bearing: 8 },
});

/** The thrown ball: it flies on, up and down at random, until it hits or leaves the play area. */
class Basketball extends Projectile {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.throwBasketball(),
  };

  protected *throwBasketball(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge();

    do {
      if (this.isAboveHighRowLimit()) {
        break;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase(phase);
      yield this.presentFrame(step(ballSheet.poses.Ball, { speed: 21 }));
    } while (!this.strike({ definition: InteractionId.Basketball, contactAhead: null }));

    yield this.remove();
  }
}

/** The ball the basket baller throws. */
export const basketball = companion({
  name: UnitKind.Basketball,
  attributes: { size: UnitSize.Prop },
  poses: ballSheet,
  hits: {
    [InteractionId.Basketball]: hit(Impact.Combination, {
      height: 30,
      near: 0,
      far: 32,
      damage: 4,
    }),
  },
  unit: () => Basketball,
});
