import { BULLDOG_MOVES } from '../../data/actor-animations/bulldog.js';
import { COMBAT_MOVES } from '../../data/actor-animations/combat.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class BulldogActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.bulldogApproach.bind(this), 'spawn:default');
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
      case Impact.Knockback:
        return this.select(this.timeoutKnockback.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *timeoutKnockback(): ActorSequence {
    const move = COMBAT_MOVES.timeoutKnockback;

    this.triggerEntityTimeoutAction();
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield* this.knockedBack(move);
  }

  protected *bulldogApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'bulldogNearAttack', create: () => this.bulldogNearAttack() },
    );

    for (;;) {
      yield* this.bulldogHop();
      this.face('linked');
    }
  }

  protected *bulldogNearAttack(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogNearAttack;

    yield this.presentFrame(move.crouch);
    yield* this.bulldogLeapAttack();

    if (!this.randomAtLeast(move.skipBarkThreshold)) {
      yield* this.bulldogSoundAttack();
      yield* this.bulldogStandingAttack();
      yield* this.bulldogStandingAttack();
    }

    yield this.refresh();
  }

  protected *bulldogStandingAttack(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogStandingAttack;

    yield this.presentFrame(move.turn);
    this.face('reverse');

    for (const frame of move.scoot) {
      yield this.presentFrame(frame);
    }

    yield this.presentFrame(move.lookUp);
    this.face('reverse');

    for (const frame of move.scoot) {
      yield this.presentFrame(frame);
    }

    yield this.presentFrame(move.turn);
    this.face('reverse');
  }

  protected *bulldogSoundAttack(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogSoundAttack;

    do {
      this.sound(move.barkCue);
      yield this.presentFrame(move.sit);
      yield this.presentFrame(move.bark);
    } while (this.repeat(move.extraBarks));
  }

  protected *bulldogLeapAttack(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogLeapAttack;

    yield this.presentFrame(move.takeoff);
    this.react(
      'interruptible',
      () =>
        this.decideAfter(() => {
          this.saveCurrentAction();
        }, true),
      { name: 'bulldogLinkedAttack', create: () => this.bulldogLinkedAttack() },
    );

    for (const frame of move.flight) {
      yield this.presentFrame(frame);
    }

    this.stopReaction('interruptible');
    yield this.presentFrame(move.touchdown);
    yield this.presentFrame(move.settle);
  }

  protected *bulldogLinkedAttack(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogLinkedAttack;

    if (!this.interact(move.hit)) {
      this.react(
        'interruptible',
        () =>
          this.decideAfter(() => {
            this.saveCurrentAction();
          }, true),
        { name: 'bulldogLinkedAttack', create: () => this.bulldogLinkedAttack() },
      );
      yield this.resume();

      return;
    }

    yield this.presentFrame(move.bite);
    this.face('reverse');
    yield* this.bulldogHop();
    yield* this.bulldogHop();
    yield this.refresh();
  }

  protected *bulldogHop(): ActorSequence {
    const move = BULLDOG_MOVES.bulldogHop;

    this.face('forward');
    yield this.presentFrame(move.pushOff);

    for (const frame of move.arc) {
      yield this.presentFrame(frame);
    }

    yield this.presentFrame(move.land);
  }

  triggerEntityTimeoutAction(): void {
    this.state.timeoutTrigger = 1;
  }
}
