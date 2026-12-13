import { ANIMATION_CONTENT as karateGuyContent } from '../../data/actor-animations/karate-guy.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class KarateGuyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.karateGuyApproach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.karateGuyPatrol.bind(this), 'spawn:Patrol', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Lift:
        return this.unsupportedResponse('impact:Lift', {
          allowsLinkedFollowup: true,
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
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected *karateGuyApproach(): ActorSequence {
    this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
      name: 'karateGuyNearAttack',
      create: () => this.karateGuyNearAttack(),
    });

    cycle1: for (;;) {
      yield* this.karateGuyWalk();
      continue cycle1;
    }
  }

  protected *karateGuyNearAttack(): ActorSequence {
    if (this.randomAtLeast(karateGuyContent.karateGuyNearAttack.randomThresholds[0])) {
      cycle1: for (;;) {
        this.face('linked');
        yield* this.karateGuyWalk();
        yield* this.karateGuyWalk();
        yield* this.karateGuyWalk();
        this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
          name: 'karateGuyLinkedAttack',
          create: () => this.karateGuyLinkedAttack(),
        });
        continue cycle1;
      }
    } else {
      this.face('forward');
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[0]);
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[1]);
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[2]);
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[3]);
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[4]);
      yield this.presentFrame(karateGuyContent.karateGuyNearAttack.frames[5]);
      yield* this.karateGuyWalk();
      yield* this.karateGuyWalk();
      yield this.refresh();
    }
  }

  protected *karateGuyPatrol(): ActorSequence {
    cycle1: for (;;) {
      this.face('linked');
      yield* this.karateGuyWalk();
      yield* this.karateGuyWalk();
      yield* this.karateGuyWalk();
      this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
        name: 'karateGuyLinkedAttack',
        create: () => this.karateGuyLinkedAttack(),
      });
      continue cycle1;
    }
  }

  protected *karateGuyLinkedAttack(): ActorSequence {
    if (this.linkedActorAllowsFollowup()) {
      this.face('forward');
      yield this.presentFrame(karateGuyContent.karateGuyLinkedAttack.frames[0]);
      yield this.presentFrame(karateGuyContent.karateGuyLinkedAttack.frames[1]);
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield* this.karateGuyFirstProjectile();
      yield* this.karateGuySecondProjectile();
      yield this.presentFrame(karateGuyContent.karateGuyLinkedAttack.frames[2]);
      yield this.presentFrame(karateGuyContent.karateGuyLinkedAttack.frames[3]);
      this.face('reverse');
    }

    this.face('linked');
    yield* this.karateGuyWalk();
    this.face('linked');
    yield* this.karateGuyWalk();
    yield this.refresh();
  }

  protected *karateGuyWalk(): ActorSequence {
    this.face('forward');
    yield this.presentFrame(karateGuyContent.karateGuyWalk.frames[0]);
    yield this.presentFrame(karateGuyContent.karateGuyWalk.frames[1]);
    this.interact(karateGuyContent.karateGuyWalk.interactions[0]);
    this.face('backward');
    yield this.presentFrame(karateGuyContent.karateGuyWalk.frames[2]);
    this.interact(karateGuyContent.karateGuyWalk.interactions[0]);
    yield this.presentFrame(karateGuyContent.karateGuyWalk.frames[3]);
    this.interact(karateGuyContent.karateGuyWalk.interactions[0]);
  }

  protected *karateGuyFirstProjectile(): ActorSequence {
    yield this.presentFrame(karateGuyContent.karateGuyFirstProjectile.frames[0]);

    if (!this.spawn(karateGuyContent.karateGuyFirstProjectile.spawns[0])) {
      this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
        name: 'karateGuyNearAttack',
        create: () => this.karateGuyNearAttack(),
      });

      cycle1: for (;;) {
        yield* this.karateGuyWalk();
        continue cycle1;
      }
    } else {
      yield this.presentFrame(karateGuyContent.karateGuyFirstProjectile.frames[1]);
      yield this.presentFrame(karateGuyContent.karateGuyFirstProjectile.frames[2]);
    }
  }

  protected *karateGuySecondProjectile(): ActorSequence {
    yield this.presentFrame(karateGuyContent.karateGuySecondProjectile.frames[0]);

    if (!this.spawn(karateGuyContent.karateGuySecondProjectile.spawns[0])) {
      this.react('always', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
        name: 'karateGuyNearAttack',
        create: () => this.karateGuyNearAttack(),
      });

      cycle1: for (;;) {
        yield* this.karateGuyWalk();
        continue cycle1;
      }
    } else {
      yield this.presentFrame(karateGuyContent.karateGuySecondProjectile.frames[1]);
      yield this.presentFrame(karateGuyContent.karateGuySecondProjectile.frames[2]);
    }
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

  /** A linked target's recovery window controls the projectile follow-up. */
  linkedActorAllowsFollowup(): boolean {
    return (
      this.game.actors.get(this.state.linkedSlot)?.control.lastSelection?.allowsLinkedFollowup ??
      true
    );
  }
}
