import { Impact, SpawnBehavior } from '../action.js';
import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { EffectActor } from '../effect.js';
import type { ActorSequence, Starts } from '../actor.js';
import { Interruption } from '../slots.js';
import { step } from '../shared/frames.js';
import { companion } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';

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
class KarateHandsActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => this.secondLinkedImpact(),
  };

  protected *firstLinkedImpact(): ActorSequence {
    yield* this.blast(handsSheet.poses.Diagonal, InteractionId.DiagonalBlast);
  }

  protected *secondLinkedImpact(): ActorSequence {
    yield* this.blast(handsSheet.poses.Horizontal, InteractionId.HorizontalBlast);
  }

  private *blast(pose: Pose, definition: InteractionId): ActorSequence {
    const hands = { definition, contactAhead: null };

    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.presentFrame(step(pose));
    this.strike(hands);
    yield this.remove();
  }

  protected *finishLinkedImpact(): ActorSequence {
    yield this.remove();
  }
}

/** The blasts the karate guy fires from his hands. */
export const karateHands = companion({
  name: ActorKind.KarateHands,
  size: ActorSize.Prop,
  poses: handsSheet,
  health: 3,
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
  actor: () => KarateHandsActor,
});
