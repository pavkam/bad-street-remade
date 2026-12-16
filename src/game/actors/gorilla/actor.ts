import { moves } from './moves.js';
import { Impact, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { Interruption } from '../../playfield/slots.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  /** The player is close enough for the projectile attack within this many world units. */
  projectileRange: 66,
  /** The player is close enough to leap at within this many world units. */
  leapRange: 90,
  boundaryApproach: {
    /** He jump-attacks again instead of advancing on the player. */
    jumpAgainPercent: 50,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class GorillaActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.boundaryApproach(),
  };

  /** Not lifted. */
  protected override readonly unanswered = [Impact.Lift];

  protected *approach(): ActorSequence {
    for (;;) {
      this.letArmsEnd();
      this.setInterruption(Interruption.ByHitsOnly);
      this.face('partner');
      yield* this.walk();
      this.react('interruptible', () => this.isPlayerWithinProjectileRange(), {
        create: () => this.nearAttack(),
      });
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    yield this.presentFrame(move.windUp);
    yield* this.projectileAttack();
    this.face('reverse');

    do {
      yield* this.walk();
    } while (this.carriedCountLeft(move.retreatWalks));

    yield this.refresh();
  }

  protected *boundaryApproach(): ActorSequence {
    const move = moves.boundaryApproach;

    this.letArmsEnd();
    this.face('partner');
    this.setInterruption(Interruption.ByHitsOnly);

    if (this.isBeyondEntryLimit()) {
      yield* this.walk();
      yield this.refresh();

      return;
    }

    for (;;) {
      yield* this.jumpAttack();

      if (this.chance(choices.boundaryApproach.jumpAgainPercent)) {
        continue;
      }

      this.react('interruptible', () => this.isBeyondEntryLimit(), {
        create: () => this.boundaryTurn(),
      });

      while (!this.isPlayerWithinLeapRange()) {
        yield* this.walk();
      }

      yield* this.leap();

      yield* this.stalk(move);
    }
  }

  /** Once he has leapt at the player he stalks them until a reaction takes over. */
  private *stalk(move: typeof moves.boundaryApproach): ActorSequence {
    for (;;) {
      if (this.isPlayerWithinMarginalReach()) {
        yield this.presentFrame(move.beforeProjectile);
        yield* this.projectileAttack();
        this.face('reverse');
      }

      yield* this.walk();
    }
  }

  protected *boundaryTurn(): ActorSequence {
    this.face('partner');
    yield this.presentFrame(moves.boundaryTurn.turned);
    yield this.refresh();
  }

  protected *projectileAttack(): ActorSequence {
    const move = moves.projectileAttack;

    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.keepArmsSwinging();
    yield this.presentFrame(move.windUp);

    while (this.launch(move.attack)) {
      yield* this.presentFrames(move.throwSequence);

      if (!this.carriedCountLeft(move.throws)) {
        break;
      }
    }

    this.letArmsEnd();
    yield this.presentFrame(move.recover);
  }

  protected *jumpAttack(): ActorSequence {
    const move = moves.jumpAttack;

    yield this.presentFrame(move.windUp);

    if (this.changeSize(move.leapSize)) {
      this.setInterruption(Interruption.ByNothing);
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      yield* this.presentFrames(move.ascent);

      this.launch(move.shockwave);

      yield* this.presentFrames(move.descent);

      this.sound(move.landingCue);
      yield this.presentFrame(move.touchdown);
      this.requestBlowResponse();
      this.changeSize(move.restoreSize);
    }

    this.setInterruption(Interruption.ByAnything);
    yield this.presentFrame(move.recover);
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *leap(): ActorSequence {
    const move = moves.leap;

    yield this.presentFrame(move.windUp);
    this.setInterruption(Interruption.ByNothing);

    if (this.changeSize(move.leapSize)) {
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      yield* this.presentFrames([...move.ascent, ...move.descent]);

      this.sound(move.landingCue);
      yield this.presentFrame(move.touchdown);
      this.requestBlowResponse();
      this.changeSize(move.restoreSize);
    }

    this.setInterruption(Interruption.ByAnything);
  }

  keepArmsSwinging(): void {
    this.game.shared.armsKeepSwinging = true;
  }

  letArmsEnd(): void {
    this.game.shared.armsKeepSwinging = false;
  }

  /** The gorilla's blow lands as it touches down: the frame shakes briefly. */
  private requestBlowResponse(): void {
    this.game.response.requestShake();
  }

  /** Whether the player is close enough for the projectile attack. */
  private isPlayerWithinProjectileRange(): boolean {
    return this.horizontalPlayerDistance() < choices.projectileRange;
  }

  /** Whether the player is close enough to leap at. */
  private isPlayerWithinLeapRange(): boolean {
    return this.horizontalPlayerDistance() < choices.leapRange;
  }
}
