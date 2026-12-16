import { moves as gorillaMoves } from './moves.js';
import { moves } from './attack-moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../playfield/slots.js';

/** Owns its behavior methods and mutable action context. */
export class GorillaAttackActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.spinBanana(),
    [SpawnBehavior.LinkedAttack]: () => this.swingGorillaArms(),
  };

  protected *swingGorillaArms(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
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
    this.setInterruption(Interruption.ByNothing);
    const move = moves.spinBanana;

    this.state.doubledLines = false;
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      if (!this.isAboveHighRowLimit()) {
        this.applyRandomHeightOffsetAndResetMotionPhase(phase);
        this.face('forward');
        yield this.presentFrame(move.forwardSpin);

        if (!this.strike(move.hit) && !this.isAboveHighRowLimit()) {
          this.applyRandomHeightOffsetAndResetMotionPhase(phase);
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
    return this.game.shared.armsKeepSwinging || this.partnerCommandMatches();
  }
}
