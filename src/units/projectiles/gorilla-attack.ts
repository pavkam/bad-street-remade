import { Projectile } from './projectile.js';
import { Impact } from '../../combat/impact.js';
import { SpawnBehavior } from '../action.js';
import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import type { ActorSequence, Starts } from '../actor.js';
import { Interruption } from '../slots.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit, InteractionId } from '../../combat/hits.js';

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
class GorillaAttackActor extends Projectile {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.spinBanana(),
    [SpawnBehavior.LinkedAttack]: () => this.swingGorillaArms(),
  };

  protected *swingGorillaArms(): ActorSequence {
    const { ArmLevel, ArmRaised } = attackSheet.poses;

    this.setInterruption(Interruption.ByNothing);
    this.react('always', () => !this.shouldKeepSwinging(), {
      create: () => this.vanish(),
    });
    yield this.presentFrame(step(ArmLevel, { stop: true }));
    this.strike({ definition: InteractionId.Arms, contactAhead: null });
    yield this.presentFrame(step(ArmLevel, { hold: 2 }));
    yield this.presentFrame(step(ArmRaised));
    this.strike({ definition: InteractionId.Arms, contactAhead: null });
    yield this.presentFrame(step(ArmRaised, { hold: 2 }));
    yield this.remove();
  }

  /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
  protected *spinBanana(): ActorSequence {
    const spin = step(attackSheet.poses.Banana, { speed: 15 });
    const banana = { definition: InteractionId.Banana, contactAhead: null };

    this.setInterruption(Interruption.ByNothing);
    this.state.doubledLines = false;
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge();

    for (;;) {
      if (!this.isAboveHighRowLimit()) {
        this.applyRandomHeightOffsetAndResetMotionPhase(phase);
        this.face('forward');
        yield this.presentFrame(spin);

        if (!this.strike(banana) && !this.isAboveHighRowLimit()) {
          this.applyRandomHeightOffsetAndResetMotionPhase(phase);
          this.face('backward');
          yield this.presentFrame(spin);

          if (!this.strike(banana)) {
            continue;
          }
        }
      }

      yield this.remove();

      return;
    }
  }

  shouldKeepSwinging(): boolean {
    return this.game.shared.armsKeepSwinging || this.partnerCommandMatches();
  }
}

/** The swing of the gorilla’s arms, and the banana he throws. */
export const gorillaAttack = companion({
  name: ActorKind.GorillaAttack,
  attributes: { size: ActorSize.Prop },
  poses: attackSheet,
  hits: {
    [InteractionId.Banana]: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }),
    [InteractionId.Arms]: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }),
  },
  actor: () => GorillaAttackActor,
});
