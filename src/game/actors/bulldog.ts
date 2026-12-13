import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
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
          allowsLinkedFollowup: true,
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
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected *timeoutKnockback(): ActorSequence {
    this.triggerEntityTimeoutAction();
    this.hurt(combatContent.timeoutKnockback.healthCosts[0]);
    this.award(combatContent.timeoutKnockback.scoreAwards[0]);
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.nudge(combatContent.timeoutKnockback.shifts[0]);
    this.alignLinkedAnchor(combatContent.timeoutKnockback.shifts[1]);
    yield this.presentFrame(combatContent.timeoutKnockback.frames[0]);
    this.sound(combatContent.timeoutKnockback.sounds[0]);
    this.nudge(combatContent.timeoutKnockback.shifts[1]);
    yield this.presentFrame(combatContent.timeoutKnockback.frames[1]);

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.timeoutKnockback.frames[2]);

      if (this.linkedActionActive()) {
        continue cycle1;
      } else {
        yield this.presentFrame(combatContent.timeoutKnockback.frames[3]);
        yield this.refresh();

        return;
      }
    }
  }

  triggerEntityTimeoutAction(): void {
    this.state.timeoutTrigger = 1;
  }
}
