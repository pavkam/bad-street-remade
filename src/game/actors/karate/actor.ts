import { moves } from './moves.js';
import { Interruption, partnerOf } from '../../playfield/slots.js';
import { Impact, SpawnBehavior } from '../action.js';
import type { ActorFrame, ActorSequence, LaunchedSpawn, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  nearAttack: {
    /** He keeps rolling at the player instead of firing hand-blasts. */
    rollInsteadPercent: 5,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class KarateGuyActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.patrol(),
  };

  /** Not lifted, staggered or knocked back. */
  protected override readonly unanswered = [Impact.Lift, Impact.Stagger, Impact.Knockback];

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

    if (this.chance(choices.nearAttack.rollInsteadPercent)) {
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
      this.face('partner');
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

    if (this.partnerAllowsFollowup()) {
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

    this.face('partner');
    yield* this.walk();
    this.face('partner');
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
    blast: LaunchedSpawn,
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

  protected override *whenTimedOut(): ActorSequence {
    for (;;) {
      this.setInterruption(Interruption.ByNothing);
      this.face('left');

      this.roamFreely();

      if (this.isInExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.walk();
    }
  }

  /** Use the target’s last selected action, even while a new request is pending. */
  partnerAllowsFollowup(): boolean {
    return (
      this.game.actors.get(partnerOf(this.state).index)?.control.lastSelection
        ?.allowsLinkedFollowup ?? true
    );
  }
}
