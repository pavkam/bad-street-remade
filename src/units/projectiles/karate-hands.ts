import { Projectile } from './projectile.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import type { Hit } from '../../combat/index.js';
import { hit } from '../../combat/hit.js';
import type { UnitSequence } from '../unit-script.js';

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
  static readonly hits = {
    /** The first, diagonal blast. */
    diagonal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 2 }),
    /** The second, horizontal one. */
    horizontal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 1 }),
  };

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => this.secondLinkedImpact(),
  };

  protected *firstLinkedImpact(): UnitSequence {
    yield* this.blast(handsSheet.poses.Diagonal, KarateHands.hits.diagonal);
  }

  protected *secondLinkedImpact(): UnitSequence {
    yield* this.blast(handsSheet.poses.Horizontal, KarateHands.hits.horizontal);
  }

  private *blast(pose: Pose, blast: Hit): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.vanish(),
    });
    yield this.presentFrame(step(pose));
    this.strike(blast);
    yield this.presentFrame(step(pose));
    this.strike(blast);
    yield this.remove();
  }
}

/** The blasts the karate guy fires from his hands. */
export const karateHands = companion({
  name: UnitKind.KarateHands,
  attributes: { size: UnitSize.Prop },
  poses: handsSheet,
  unit: () => KarateHands,
});
