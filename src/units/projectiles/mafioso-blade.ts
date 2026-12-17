import { Impact, SpawnBehavior } from '../action.js';
import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { EffectActor } from '../effect.js';
import type { ActorSequence, Starts } from '../actor.js';
import { Interruption } from '../slots.js';
import { step } from '../shared/frames.js';
import { companion } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';

const bladeSheet = poseSheet('mafioso-blade', {
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 2 },
});

const UPPER_CUT = { definition: InteractionId.BladeUpperCut, contactAhead: null } as const;
const LOWER_CUT = { definition: InteractionId.BladeLowerCut, contactAhead: null } as const;

/** How far back along the facing the blade jumps between the two halves of a crossing cut. */
const CROSSING_SHIFT = -80;

/** The blade of one strike. It is gone as soon as the mafioso does something else. */
class MafiosoBladeActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.doubleLinkedImpact(),
    [SpawnBehavior.UpperImpact]: () => this.upperLinkedImpact(),
    [SpawnBehavior.LowerImpact]: {
      play: () => this.lowerLinkedImpact(),
      policy: { allowsLinkedFollowup: false },
    },
    [SpawnBehavior.CrossingImpact]: () => this.crossingLinkedImpact(),
  };

  protected override *whenDead(): ActorSequence {
    yield* this.crossingLinkedImpact();
  }

  /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
  private beginLinkedImpact(): void {
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishCrossingImpact(),
    });
  }

  protected *doubleLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.upperCut();
    yield* this.lowerCut();
    yield this.remove();
  }

  protected *upperLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.upperCut();
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.lowerCut();
    yield this.remove();
  }

  private *upperCut(): ActorSequence {
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
  }

  private *lowerCut(): ActorSequence {
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
  }

  /** Cuts across the player, jumps back, turns round and cuts again. */
  protected *crossingLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    this.nudge(CROSSING_SHIFT);
    this.face('reverse');
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    yield this.remove();
  }

  protected *finishCrossingImpact(): ActorSequence {
    yield this.remove();
  }
}

/** The blade of the mafioso, thrown out ahead of him with every strike. */
export const mafiosoBlade = companion({
  name: ActorKind.MafiosoBlade,
  size: ActorSize.Prop,
  poses: bladeSheet,
  health: 3,
  hits: {
    [InteractionId.BladeUpperCut]: hit(Impact.Combination, {
      height: 40,
      near: -20,
      far: 30,
      damage: 1,
    }),
    [InteractionId.BladeLowerCut]: hit(Impact.Combination, {
      height: 32,
      near: -20,
      far: 30,
      damage: 2,
    }),
  },
  actor: () => MafiosoBladeActor,
});
