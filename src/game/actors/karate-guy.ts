import { KARATE_GUY_MOVES } from '../../data/actor-animations/karate-guy.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorFrame, ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import type { LinkedSpawn } from './game-actor.js';

/** Owns its behavior methods and mutable action context. */
export class KarateGuyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.karateGuyApproach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.karateGuyPatrol.bind(this), 'spawn:Patrol');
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

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.karateGuyExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *karateGuyApproach(): ActorSequence {
    this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
      name: 'karateGuyNearAttack',
      create: () => this.karateGuyNearAttack(),
    });

    for (;;) {
      yield* this.karateGuyWalk();
    }
  }

  protected *karateGuyNearAttack(): ActorSequence {
    const move = KARATE_GUY_MOVES.karateGuyNearAttack;

    if (this.randomAtLeast(move.rollInsteadThreshold)) {
      yield* this.karateGuyPatrol();

      return;
    }

    this.face('forward');
    yield this.presentFrame(move.stanceUp);
    yield this.presentFrame(move.steady);
    yield this.presentFrame(move.ready);
    yield* this.karateGuyFirstProjectile();
    yield* this.karateGuySecondProjectile();
    yield this.presentFrame(move.pauseBetweenVolleys);
    yield* this.karateGuyFirstProjectile();
    yield* this.karateGuySecondProjectile();
    yield this.presentFrame(move.settle);
    yield this.presentFrame(move.finish);
    yield* this.karateGuyWalk();
    yield* this.karateGuyWalk();
    yield this.refresh();
  }

  protected *karateGuyPatrol(): ActorSequence {
    for (;;) {
      this.face('linked');
      yield* this.karateGuyWalk();
      yield* this.karateGuyWalk();
      yield* this.karateGuyWalk();
      this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
        name: 'karateGuyLinkedAttack',
        create: () => this.karateGuyLinkedAttack(),
      });
    }
  }

  protected *karateGuyLinkedAttack(): ActorSequence {
    const move = KARATE_GUY_MOVES.karateGuyLinkedAttack;

    if (this.linkedActorAllowsFollowup()) {
      this.face('forward');
      yield this.presentFrame(move.stanceUp);
      yield this.presentFrame(move.steady);
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield this.presentFrame(move.ready);
      yield this.presentFrame(move.finish);
      this.face('reverse');
    }

    this.face('linked');
    yield* this.karateGuyWalk();
    this.face('linked');
    yield* this.karateGuyWalk();
    yield this.refresh();
  }

  protected *karateGuyWalk(): ActorSequence {
    const move = KARATE_GUY_MOVES.karateGuyWalk;

    this.face('forward');
    yield this.presentFrame(move.rollSide);
    yield this.presentFrame(move.tuck);
    this.interact(move.bump);
    this.face('backward');
    yield this.presentFrame(move.rollSideBack);
    this.interact(move.bump);
    yield this.presentFrame(move.rollFront);
    this.interact(move.bump);
  }

  protected *karateGuyFirstProjectile(): ActorSequence {
    const move = KARATE_GUY_MOVES.karateGuyFirstProjectile;

    yield this.presentFrame(move.aim);
    yield* this.fireBlast(move.blast, move.release, move.followThrough);
  }

  protected *karateGuySecondProjectile(): ActorSequence {
    const move = KARATE_GUY_MOVES.karateGuySecondProjectile;

    yield this.presentFrame(move.aim);
    yield* this.fireBlast(move.blast, move.release, move.followThrough);
  }

  /** A blast that cannot spawn leaves the fighter rolling at the player until a reaction takes over. */
  private *fireBlast(
    blast: LinkedSpawn,
    release: ActorFrame,
    followThrough: ActorFrame,
  ): ActorSequence {
    if (!this.spawn(blast)) {
      this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
        name: 'karateGuyNearAttack',
        create: () => this.karateGuyNearAttack(),
      });

      for (;;) {
        yield* this.karateGuyWalk();
      }
    }

    yield this.presentFrame(release);
    yield this.presentFrame(followThrough);
  }

  protected *karateGuyExit(): ActorSequence {
    cycle1: for (;;) {
      this.state.actionMode = ActionMode.Locked;
      this.face('left');

      if (this.clearBoundaryModeAndCheckExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.karateGuyWalk();
      continue cycle1;
    }
  }

  /** Use the target’s last selected action, even while a new request is pending. */
  linkedActorAllowsFollowup(): boolean {
    return (
      this.game.actors.get(this.state.linkedSlot)?.control.lastSelection?.allowsLinkedFollowup ??
      true
    );
  }
}
