import { GORILLA_MOVES } from '../../data/actor-animations/gorilla.js';
import { GORILLA_ATTACK_MOVES } from '../../data/actor-animations/gorilla-attack.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** Owns its behavior methods and mutable action context. */
export class GorillaAttackActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.spinBanana.bind(this), 'spawn:default');
      case SpawnBehavior.LinkedAttack:
        return this.select(this.swingGorillaArms.bind(this), 'spawn:LinkedAttack');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected *swingGorillaArms(): ActorSequence {
    const move = GORILLA_MOVES.swingGorillaArms;

    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedCommandUnlessBypassed(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });
    yield this.presentFrame(move.reachFirst);
    this.interact(move.hit);
    yield this.presentFrame(move.holdFirst);
    yield this.presentFrame(move.reachSecond);
    this.interact(move.hit);
    yield this.presentFrame(move.holdSecond);
    yield this.remove();
  }

  protected *spinBanana(): ActorSequence {
    const move = GORILLA_ATTACK_MOVES.spinBanana;

    this.assignCurrentAssetEffect();
    this.chooseRandomHeightPhase();
    this.copyLinkedMovementFacing();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    for (;;) {
      if (!this.compareEntityHeightWithTwenty().below) {
        this.applyRandomHeightOffsetAndResetMotionPhase();
        this.face('forward');
        yield this.presentFrame(move.forwardSpin);

        if (!this.interact(move.hit) && !this.compareEntityHeightWithTwenty().below) {
          this.applyRandomHeightOffsetAndResetMotionPhase();
          this.face('backward');
          yield this.presentFrame(move.backwardSpin);

          if (!this.interact(move.hit)) {
            continue;
          }
        }
      }

      yield this.remove();

      return;
    }
  }

  compareLinkedCommandUnlessBypassed(): boolean {
    return this.game.entities.linkedCommandBypass >= 1 || this.compareLinkedEntityCommand().matches;
  }
}
