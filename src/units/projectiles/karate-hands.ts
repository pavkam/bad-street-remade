import { Projectile } from './projectile.js';
import { Impact } from '../../combat/impact.js';
import { SpawnBehavior } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import type { UnitSequence, Starts } from '../unit.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit, InteractionId } from '../../combat/hits.js';

const handsSheet = poseSheet('karate-hands', {
  Diagonal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 4,
  },
});

/** The blast of his hands: it strikes twice where it stands, and is gone when he does something else. */
class KarateHands extends Projectile {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => this.secondLinkedImpact(),
  };

  protected *firstLinkedImpact(): UnitSequence {
    yield* this.blast(handsSheet.poses.Diagonal, InteractionId.DiagonalBlast);
  }

  protected *secondLinkedImpact(): UnitSequence {
    yield* this.blast(handsSheet.poses.Horizontal, InteractionId.HorizontalBlast);
  }

  private *blast(pose: Pose, definition: InteractionId): UnitSequence {
    const hands = { definition, contactAhead: null };

    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.vanish(),
    });
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.remove();
  }
}

/** The blasts the karate guy fires from his hands. */
export const karateHands = companion({
  name: UnitKind.KarateHands,
  attributes: { size: UnitSize.Prop },
  poses: handsSheet,
  hits: {
    [InteractionId.DiagonalBlast]: hit(Impact.Combination, {
      height: 32,
      near: 0,
      far: 32,
      damage: 2,
    }),
    [InteractionId.HorizontalBlast]: hit(Impact.Combination, {
      height: 32,
      near: 0,
      far: 32,
      damage: 1,
    }),
  },
  unit: () => KarateHands,
});
