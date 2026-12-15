import { knockedBack } from '../combat/knockback.js';
import { standardExit } from '../combat/locomotion.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { ActionMode, type ActionSelection, Impact, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { moves } from './moves.js';

/** Owns its behavior methods and mutable action context. */
export class BulldogActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.approach.bind(this), 'spawn:default');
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
    return this.select(() => standardExit(this), 'timeout', {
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
    yield* knockedBack(this, move);
  }

  protected *approach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.hop();
      this.face('linked');
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    yield this.presentFrame(move.crouch);
    yield* this.leapAttack();

    if (!this.randomAtLeast(move.skipBarkThreshold)) {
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

    do {
      this.sound(move.barkCue);
      yield this.presentFrame(move.sit);
      yield this.presentFrame(move.bark);
    } while (this.repeat(move.extraBarks));
  }

  protected *leapAttack(): ActorSequence {
    const move = moves.leapAttack;

    yield this.presentFrame(move.takeoff);
    this.react('interruptible', () => this.saveCurrentAction(), {
      create: () => this.linkedAttack(),
    });

    yield* this.presentFrames(move.flight);

    this.stopReaction('interruptible');
    yield this.presentFrame(move.touchdown);
    yield this.presentFrame(move.settle);
  }

  protected *linkedAttack(): ActorSequence {
    const move = moves.linkedAttack;

    if (!this.interact(move.hit)) {
      this.react('interruptible', () => this.saveCurrentAction(), {
        create: () => this.linkedAttack(),
      });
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

  triggerEntityTimeoutAction(): void {
    this.state.timeoutTrigger = 1;
  }
}
