import { passesFor } from '../shared/frames.js';
import { moves } from './thrown-object-moves.js';
import { requiredAt } from '../../encoding.js';
import { ActionMode, type ActionSelection, ActorSignal, Impact, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import type { ScriptSequence } from '../../scripting.js';

/** The row past which a thrown pickup turns. */
const PICKUP_TURN_HEIGHT = 70;
/** The player's health after collecting a heart. */
const MAXIMUM_PLAYER_HEALTH = 10;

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

  override deathResponse(): ActionSelection {
    return this.select(this.bombFuse.bind(this), 'death');
  }

  protected *bombFuse(): ActorSequence {
    const move = moves.bombFuse;

    this.state.actionMode = ActionMode.Interruptible;
    this.game.renderer.drawPropWithSingleLines();
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      create: () => this.removeOffscreen(),
    });
    yield this.presentFrame(move.drop);

    do {
      yield* this.presentFrames(move.sputter);
    } while (this.sharedCountLeft(passesFor(move.extraSputters)));

    this.setPlayerAttackerHeading();
    this.sound(move.blastCue);
    this.broadcast(ActorSignal.Blast);

    yield* this.presentFrames(move.blast);

    yield this.remove();
  }

  protected *bonusBounce(): ActorSequence {
    const move = moves.bonusBounce;

    this.state.actionMode = ActionMode.Locked;
    this.copyPlayerMotionDirection();
    this.award(move.scoreAward);
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      create: () => this.removeParticle(),
    });

    for (;;) {
      yield* this.presentFrames(move.bounce);
    }
  }

  /** The pickup bobs up and down until the player touches it (true) or the bobbing runs out. */
  private *bobUntilCollected(
    move: typeof moves.collectableApproach,
  ): ScriptSequence<void, boolean> {
    let collected: boolean;

    do {
      yield this.presentFrame(move.bobUp);
      collected = this.interact(move.pickup);

      if (!collected) {
        yield this.presentFrame(move.bobDown);
        collected = this.interact(move.pickup);
      }
    } while (!collected && this.sharedCountLeft(passesFor(move.extraBobs)));

    return collected;
  }

  protected *collectableApproach(): ActorSequence {
    const move = moves.collectableApproach;

    this.game.renderer.drawPropWithSingleLines();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      create: () => this.removeOffscreen(),
    });

    for (;;) {
      yield this.presentFrame(move.hover);

      if (!this.interact(move.pickup)) {
        if (this.sharedCountLeft(passesFor(move.extraHovers))) {
          continue;
        }

        const collected = yield* this.bobUntilCollected(move);

        if (!collected) {
          if (this.isPastPickupTurnHeight()) {
            continue;
          }

          yield this.remove();

          return;
        }
      }

      this.restorePlayerHealth();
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
    const move = moves.travelingImpact;

    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      create: () => this.finishTravelingImpact(),
    });

    do {
      yield this.presentFrame(move.flight);
    } while (!this.interact(move.hit));

    this.sound(move.hitCue);
    yield this.remove();
  }

  protected *finishTravelingImpact(): ActorSequence {
    this.sound(moves.finishTravelingImpact.expireCue);
    yield this.remove();
  }

  /** Whether the actor is past row 70, the height at which a thrown pickup turns. */
  isPastPickupTurnHeight(): boolean {
    return this.state.y > PICKUP_TURN_HEIGHT;
  }

  restorePlayerHealth(): void {
    this.game.entities.player.health = MAXIMUM_PLAYER_HEALTH;
  }

  copyPlayerMotionDirection(): void {
    this.state.direction = requiredAt(
      this.game.entities.items,
      this.game.entities.playerEntitySlot,
    ).direction;
  }
}

/** A bomb: the fuse and explosion of the thrown-object family, with no behavior of its own. */
export class BombActor extends ThrownObjectActor {}

/** A flying heart: the collectible of the thrown-object family. */
export class FlyingHeartActor extends ThrownObjectActor {}

/** The purse a granny throws, with the thrown-object family's behavior. */
export class GrannyPurseActor extends ThrownObjectActor {}

/** The projectile with no visible picture, which still hits and expires like any thrown object. */
export class InvisibleProjectileActor extends ThrownObjectActor {}
