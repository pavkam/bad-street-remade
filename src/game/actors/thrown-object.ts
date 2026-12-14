import { THROWN_OBJECT_MOVES } from '../../data/actor-animations/thrown-object.js';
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
        return this.select(this.collectableApproach.bind(this), 'spawn:Collectable');
      case SpawnBehavior.Bomb:
        return this.select(this.bombFuse.bind(this), 'spawn:Bomb');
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
    return this.select(this.bombFuse.bind(this), 'death');
  }

  protected *bombFuse(): ActorSequence {
    const move = THROWN_OBJECT_MOVES.bombFuse;

    this.state.actionMode = ActionMode.Interruptible;
    this.setRendererControlToNegativeTwo();
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeOffscreen',
      create: () => this.removeOffscreen(),
    });
    yield this.presentFrame(move.drop);

    do {
      for (const frame of move.sputter) {
        yield this.presentFrame(frame);
      }
    } while (this.repeat(move.extraSputters));

    this.setPlayerSideFromEntityProjectedX();
    this.sound(move.blastCue);
    this.broadcast(ActorSignal.Blast);

    for (const frame of move.blast) {
      yield this.presentFrame(frame);
    }

    yield this.remove();
  }

  protected *bonusBounce(): ActorSequence {
    const move = THROWN_OBJECT_MOVES.bonusBounce;

    this.state.actionMode = ActionMode.Locked;
    this.copyPlayerMotionDirection();
    this.award(move.scoreAward);
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    for (;;) {
      for (const frame of move.bounce) {
        yield this.presentFrame(frame);
      }
    }
  }

  protected *collectableApproach(): ActorSequence {
    const move = THROWN_OBJECT_MOVES.collectableApproach;

    this.setRendererControlToNegativeTwo();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeOffscreen',
      create: () => this.removeOffscreen(),
    });

    for (;;) {
      yield this.presentFrame(move.hover);

      if (!this.interact(move.pickup)) {
        if (this.repeat(move.extraHovers)) {
          continue;
        }

        // The pickup bobs up and down until the player touches it or the bobbing runs out.
        let collected: boolean;

        do {
          yield this.presentFrame(move.bobUp);
          collected = this.interact(move.pickup);

          if (!collected) {
            yield this.presentFrame(move.bobDown);
            collected = this.interact(move.pickup);
          }
        } while (!collected && this.repeat(move.extraBobs));

        if (!collected) {
          if (this.compareEntityHeightWithSeventy().above) {
            continue;
          }

          yield this.remove();

          return;
        }
      }

      this.restorePlayerStaminaToTen();
      this.award(move.scoreAward);
      this.sound(move.pickupCue);
      yield this.remove();

      return;
    }
  }

  protected *removeOffscreen(): ActorSequence {
    yield this.remove();
  }

  protected *travelingImpact(): ActorSequence {
    const move = THROWN_OBJECT_MOVES.travelingImpact;

    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'finishTravelingImpact',
      create: () => this.finishTravelingImpact(),
    });

    do {
      yield this.presentFrame(move.flight);
    } while (!this.interact(move.hit));

    this.sound(move.hitCue);
    yield this.remove();
  }

  protected *finishTravelingImpact(): ActorSequence {
    this.sound(THROWN_OBJECT_MOVES.finishTravelingImpact.expireCue);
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
