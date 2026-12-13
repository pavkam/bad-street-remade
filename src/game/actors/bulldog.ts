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

  triggerEntityTimeoutAction(): void {
    this.state.timeoutTrigger = 1;
  }
}
