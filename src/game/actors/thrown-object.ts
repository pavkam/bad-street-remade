import { ANIMATION_CONTENT as thrownObjectContent } from '../../data/actor-animations/thrown-object.js';
import { requiredAt } from '../encoding.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';
import { ACTOR_RULES } from './rule-values.js';

/** Shared behavior for this actor family. */
export abstract class ThrownObjectActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.travelingImpact.bind(this), 'spawn:default');
      case SpawnBehavior.Collectable:
        return this.select(this.collectableApproach.bind(this), 'spawn:Collectable', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.Bomb:
        return this.select(this.bombFuse.bind(this), 'spawn:Bomb', { allowsLinkedFollowup: false });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockback:
        return this.select(this.bonusBounce.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.bombFuse.bind(this), 'death', { allowsLinkedFollowup: false });
  }

  protected *bombFuse(): ActorSequence {
    this.state.actionMode = ActionMode.Interruptible;
    this.setRendererControlToNegativeTwo();
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeOffscreen',
      create: () => this.removeOffscreen(),
    });
    yield this.presentFrame(thrownObjectContent.bombFuse.frames[0]);

    cycle1: for (;;) {
      yield this.presentFrame(thrownObjectContent.bombFuse.frames[1]);
      yield this.presentFrame(thrownObjectContent.bombFuse.frames[2]);

      if (this.repeat(thrownObjectContent.bombFuse.repeatCounts[0])) {
        continue cycle1;
      } else {
        this.setPlayerSideFromEntityProjectedX();
        this.sound(thrownObjectContent.bombFuse.sounds[0]);
        this.broadcast(ActorSignal.Blast);
        yield this.presentFrame(thrownObjectContent.bombFuse.frames[3]);
        yield this.presentFrame(thrownObjectContent.bombFuse.frames[4]);
        yield this.presentFrame(thrownObjectContent.bombFuse.frames[5]);
        yield this.presentFrame(thrownObjectContent.bombFuse.frames[6]);
        yield this.remove();

        return;
      }
    }
  }

  protected *bonusBounce(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.copyPlayerMotionDirection();
    this.award(thrownObjectContent.bonusBounce.scoreAwards[0]);
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    cycle1: for (;;) {
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[0]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[1]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[2]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[3]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[4]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[5]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[6]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[7]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[8]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[9]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[10]);
      yield this.presentFrame(thrownObjectContent.bonusBounce.frames[11]);
      continue cycle1;
    }
  }

  protected *collectableApproach(): ActorSequence {
    this.setRendererControlToNegativeTwo();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeOffscreen',
      create: () => this.removeOffscreen(),
    });

    cycle1: for (;;) {
      yield this.presentFrame(thrownObjectContent.collectableApproach.frames[0]);
      phase2: {
        if (!this.interact(thrownObjectContent.collectableApproach.interactions[0])) {
          if (this.repeat(thrownObjectContent.collectableApproach.repeatCounts[0])) {
            continue cycle1;
          } else {
            cycle3: for (;;) {
              yield this.presentFrame(thrownObjectContent.collectableApproach.frames[1]);

              if (!this.interact(thrownObjectContent.collectableApproach.interactions[0])) {
                yield this.presentFrame(thrownObjectContent.collectableApproach.frames[2]);

                if (!this.interact(thrownObjectContent.collectableApproach.interactions[0])) {
                  if (this.repeat(thrownObjectContent.collectableApproach.repeatCounts[1])) {
                    continue cycle3;
                  } else if (this.compareEntityHeightWithSeventy().above) {
                    continue cycle1;
                  } else {
                    yield this.remove();

                    return;
                  }
                } else {
                  break phase2;
                }
              } else {
                break phase2;
              }
            }
          }
        } else {
          break phase2;
        }
      }

      this.restorePlayerStaminaToTen();
      this.award(thrownObjectContent.collectableApproach.scoreAwards[0]);
      this.sound(thrownObjectContent.collectableApproach.sounds[0]);
      yield this.remove();

      return;
    }
  }

  protected *removeOffscreen(): ActorSequence {
    yield this.remove();
  }

  protected *travelingImpact(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'finishTravelingImpact',
      create: () => this.finishTravelingImpact(),
    });

    cycle1: for (;;) {
      yield this.presentFrame(thrownObjectContent.travelingImpact.frames[0]);

      if (!this.interact(thrownObjectContent.travelingImpact.interactions[0])) {
        continue cycle1;
      } else {
        this.sound(thrownObjectContent.travelingImpact.sounds[0]);
        yield this.remove();

        return;
      }
    }
  }

  protected *finishTravelingImpact(): ActorSequence {
    this.sound(thrownObjectContent.finishTravelingImpact.sounds[0]);
    yield this.remove();
  }

  compareEntityHeightWithSeventy(): {
    above: boolean;
    equal: boolean;
  } {
    const height = this.state.y;

    return {
      above: height > ACTOR_RULES.pickupTurnHeight,
      equal: height === ACTOR_RULES.pickupTurnHeight,
    };
  }

  restorePlayerStaminaToTen(): void {
    requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).health =
      ACTOR_RULES.maximumHealth;
  }

  setRendererControlToNegativeTwo(): void {
    this.game.renderer.rendererControl = ACTOR_RULES.impactRenderControl;
  }

  copyPlayerMotionDirection(): void {
    this.state.direction =
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).direction &
      ACTOR_RULES.byteMask;
  }
}
