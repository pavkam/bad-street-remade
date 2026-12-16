import { moves } from './moves.js';
import { linkedOf } from '../../entities/pool.js';
import { tuning } from './tuning.js';
import { type ActionSelection, Impact, Interruption, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorFrame, ActorSequence, LinkedSpawn } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** Owns its behavior methods and mutable action context. */
export class KarateGuyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.approach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.patrol.bind(this), 'spawn:Patrol');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Lift:
        return this.unsupportedResponse('impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Stagger:
        return this.unsupportedResponse('impact:Stagger');
      case Impact.Knockback:
        return this.unsupportedResponse('impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  override timeoutResponse(): ActionSelection {
    return this.select(this.exit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *approach(): ActorSequence {
    this.react('always', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    if (this.chance(tuning.nearAttack.rollInsteadPercent)) {
      yield* this.patrol();

      return;
    }

    this.face('forward');
    yield this.presentFrame(move.stanceUp);
    yield this.presentFrame(move.steady);
    yield this.presentFrame(move.ready);
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(move.pauseBetweenVolleys);
    yield* this.firstProjectile();
    yield* this.secondProjectile();
    yield this.presentFrame(move.settle);
    yield this.presentFrame(move.finish);
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *patrol(): ActorSequence {
    for (;;) {
      this.face('linked');
      yield* this.walk();
      yield* this.walk();
      yield* this.walk();
      this.react('always', () => this.isPlayerWithinMarginalReach(), {
        create: () => this.linkedAttack(),
      });
    }
  }

  protected *linkedAttack(): ActorSequence {
    const move = moves.linkedAttack;

    if (this.linkedActorAllowsFollowup()) {
      this.face('forward');
      yield this.presentFrame(move.stanceUp);
      yield this.presentFrame(move.steady);
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield* this.firstProjectile();
      yield* this.secondProjectile();
      yield this.presentFrame(move.ready);
      yield this.presentFrame(move.finish);
      this.face('reverse');
    }

    this.face('linked');
    yield* this.walk();
    this.face('linked');
    yield* this.walk();
    yield this.refresh();
  }

  protected *walk(): ActorSequence {
    const move = moves.walk;

    this.face('forward');
    yield this.presentFrame(move.rollSide);
    yield this.presentFrame(move.tuck);
    this.strike(move.bump);
    this.face('backward');
    yield this.presentFrame(move.rollSideBack);
    this.strike(move.bump);
    yield this.presentFrame(move.rollFront);
    this.strike(move.bump);
  }

  protected *firstProjectile(): ActorSequence {
    const move = moves.firstProjectile;

    yield this.presentFrame(move.aim);
    yield* this.fireBlast(move.blast, move.release, move.followThrough);
  }

  protected *secondProjectile(): ActorSequence {
    const move = moves.secondProjectile;

    yield this.presentFrame(move.aim);
    yield* this.fireBlast(move.blast, move.release, move.followThrough);
  }

  /** A blast that cannot spawn leaves the fighter rolling at the player until a reaction takes over. */
  private *fireBlast(
    blast: LinkedSpawn,
    release: ActorFrame,
    followThrough: ActorFrame,
  ): ActorSequence {
    if (!this.launch(blast)) {
      this.react('always', () => this.isPlayerWithinMarginalReach(), {
        create: () => this.nearAttack(),
      });

      for (;;) {
        yield* this.walk();
      }
    }

    yield this.presentFrame(release);
    yield this.presentFrame(followThrough);
  }

  protected *exit(): ActorSequence {
    for (;;) {
      this.setInterruption(Interruption.ByNothing);
      this.face('left');

      if (this.clearBoundaryModeAndCheckExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.walk();
    }
  }

  /** Use the target’s last selected action, even while a new request is pending. */
  linkedActorAllowsFollowup(): boolean {
    return (
      this.game.actors.get(linkedOf(this.state).slot)?.control.lastSelection
        ?.allowsLinkedFollowup ?? true
    );
  }
}
