import { knockedBack } from '../combat/knockback.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { type ActionSelection, Impact, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { moves } from './moves.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  nearAttack: {
    /** He skips the barking and the two standing turns after the leap. */
    skipBarkPercent: 75,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class BulldogActor extends CombatantActor {
  override readonly answersHoldWithBubble = true;

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
  };

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Lift:
        return undefined;
      case Impact.Knockback:
        return this.reaction(this.timeoutKnockback.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *timeoutKnockback(): ActorSequence {
    const move = COMBAT_MOVES.timeoutKnockback;

    this.triggerEntityTimeoutAction();
    this.loseStamina(move.healthCost);
    this.award(move.scoreAward);
    this.face('attacker');
    yield* knockedBack(this, move);
  }

  protected *approach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.hop();
      this.face('partner');
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    yield this.presentFrame(move.crouch);
    yield* this.leapAttack();

    if (!this.chance(choices.nearAttack.skipBarkPercent)) {
      yield* this.soundAttack();
      yield* this.standingAttack();
      yield* this.standingAttack();
    }

    yield this.refresh();
  }

  protected *standingAttack(): ActorSequence {
    const move = moves.standingAttack;

    yield this.presentFrame(move.turn);
    this.face('reverse');

    yield* this.presentFrames(move.scoot);

    yield this.presentFrame(move.lookUp);
    this.face('reverse');

    yield* this.presentFrames(move.scoot);

    yield this.presentFrame(move.turn);
    this.face('reverse');
  }

  protected *soundAttack(): ActorSequence {
    const move = moves.soundAttack;

    const barks = this.countedPasses(move.barks);

    do {
      this.sound(move.barkCue);
      yield this.presentFrame(move.sit);
      yield this.presentFrame(move.bark);
    } while (barks.another());
  }

  protected *leapAttack(): ActorSequence {
    const move = moves.leapAttack;

    yield this.presentFrame(move.takeoff);
    this.react(
      'interruptible',
      () => true,
      { create: () => this.linkedAttack() },
      { setAside: true },
    );

    yield* this.presentFrames(move.flight);

    this.stopReaction('interruptible');
    yield this.presentFrame(move.touchdown);
    yield this.presentFrame(move.settle);
  }

  protected *linkedAttack(): ActorSequence {
    const move = moves.linkedAttack;

    if (!this.strike(move.hit)) {
      this.react(
        'interruptible',
        () => true,
        { create: () => this.linkedAttack() },
        { setAside: true },
      );
      yield this.resume();

      return;
    }

    yield this.presentFrame(move.bite);
    this.face('reverse');
    yield* this.hop();
    yield* this.hop();
    yield this.refresh();
  }

  protected *hop(): ActorSequence {
    const move = moves.hop;

    this.face('forward');
    yield this.presentFrame(move.pushOff);

    yield* this.presentFrames(move.arc);

    yield this.presentFrame(move.land);
  }

  private triggerEntityTimeoutAction(): void {
    this.state.timeout.passed = true;
  }
}
