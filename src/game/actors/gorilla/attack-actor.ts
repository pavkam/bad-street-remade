import { moves as gorillaMoves } from './moves.js';
import { moves } from './attack-moves.js';
import { Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class GorillaAttackActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: {
      play: () => this.spinBanana(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.LinkedAttack]: {
      play: () => this.swingGorillaArms(),
      policy: { interruption: Interruption.ByNothing },
    },
  };

  protected *swingGorillaArms(): ActorSequence {
    const move = gorillaMoves.swingArms;

    this.react('always', () => !this.shouldKeepSwinging(), {
      create: () => this.removeParticle(),
    });
    yield this.presentFrame(move.reachFirst);
    this.strike(move.hit);
    yield this.presentFrame(move.holdFirst);
    yield this.presentFrame(move.reachSecond);
    this.strike(move.hit);
    yield this.presentFrame(move.holdSecond);
    yield this.remove();
  }

  protected *spinBanana(): ActorSequence {
    const move = moves.spinBanana;

    this.game.renderer.drawPropWithSingleLines();
    this.chooseRandomHeightPhase();
    this.copyLinkedMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      if (!this.isAboveHighRowLimit()) {
        this.applyRandomHeightOffsetAndResetMotionPhase();
        this.face('forward');
        yield this.presentFrame(move.forwardSpin);

        if (!this.strike(move.hit) && !this.isAboveHighRowLimit()) {
          this.applyRandomHeightOffsetAndResetMotionPhase();
          this.face('backward');
          yield this.presentFrame(move.backwardSpin);

          if (!this.strike(move.hit)) {
            continue;
          }
        }
      }

      yield this.remove();

      return;
    }
  }

  shouldKeepSwinging(): boolean {
    return this.game.sharedByKind.gorilla.armsKeepSwinging || this.linkedCommandMatches();
  }
}
