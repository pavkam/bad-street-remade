import { ANIMATION_CONTENT as gorillaContent } from '../../data/actor-animations/gorilla.js';
import { ANIMATION_CONTENT as gorillaAttackContent } from '../../data/actor-animations/gorilla-attack.js';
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
        return this.select(this.swingGorillaArms.bind(this), 'spawn:LinkedAttack', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected *swingGorillaArms(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedCommandUnlessBypassed(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });
    yield this.presentFrame(gorillaContent.swingGorillaArms.frames[0]);
    this.interact(gorillaContent.swingGorillaArms.interactions[0]);
    yield this.presentFrame(gorillaContent.swingGorillaArms.frames[1]);
    yield this.presentFrame(gorillaContent.swingGorillaArms.frames[2]);
    this.interact(gorillaContent.swingGorillaArms.interactions[0]);
    yield this.presentFrame(gorillaContent.swingGorillaArms.frames[3]);
    yield this.remove();
  }

  protected *spinBanana(): ActorSequence {
    this.assignCurrentAssetEffect();
    this.chooseHeightPhase();
    this.copyLinkedMotion();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    cycle1: for (;;) {
      phase2: {
        if (this.compareEntityHeightWithTwenty().below) {
          break phase2;
        } else {
          this.applyRandomHeightOffsetAndResetMotionPhase();
          this.face('forward');
          yield this.presentFrame(gorillaAttackContent.spinBanana.frames[0]);

          if (!this.interact(gorillaAttackContent.spinBanana.interactions[0])) {
            if (this.compareEntityHeightWithTwenty().below) {
              break phase2;
            } else {
              this.applyRandomHeightOffsetAndResetMotionPhase();
              this.face('backward');
              yield this.presentFrame(gorillaAttackContent.spinBanana.frames[1]);

              if (!this.interact(gorillaAttackContent.spinBanana.interactions[0])) {
                continue cycle1;
              } else {
                break phase2;
              }
            }
          } else {
            break phase2;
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
