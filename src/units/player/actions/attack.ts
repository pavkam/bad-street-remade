import { note, occupantOf, targetOccupantOf } from '../../../spike.js';
import { HoldState } from '../../../combat/hold.js';
import { sheet } from '../poses.js';
import { requiredNamed } from '../../../utils.js';
import { sameIdentity } from '../../action.js';
import { Facing, UnitDirection } from '../../facing.js';
import { Action } from './action.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** What the player can find out about the fighter he has hold of. */
type TargetTrait = 'tooHeavyToLift' | 'answersHoldWithBubble';

/**
 * An attack of the player. Most lunge at the target, give the ground back and end in `settle`; one that
 * takes hold of the target keeps it for as long as the order stands (`stillAsked`) and then lets go.
 */
export abstract class Attack extends Action {
  /** How most attacks end: he stands ready on the ground until the order changes, then hands back control. */
  protected *settle(): UnitSequence {
    do {
      this.letGo();
      yield this.show(poses.Ready, { ground: true, stop: true });
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  /** Whoever he holds is free. */
  protected letGo(): void {
    this.player.state.holdState = HoldState.Released;
  }

  /** Whether he is still asked for the attack he is playing, whichever way he has turned in it. */
  protected stillAsked(): boolean {
    const { control, state } = this.player;
    const asked = control.lastSelection?.identity;
    const now = this.player.readSelection().identity;

    return sameIdentity(
      now,
      asked?.kind === 'order' && headingOpposesFacing(state.direction, state.facing)
        ? { ...asked, name: asked.turned }
        : asked,
    );
  }

  /** Whether the fighter he attacks is of such a kind; one whose place has been freed in the meantime is not. */
  protected targetIs(trait: TargetTrait): boolean {
    const { game, state } = this.player;

    if (state.target === undefined) {
      throw new RangeError('The player has no target');
    }

    const { role } = state.target;

    if (occupantOf.get(state.target) !== targetOccupantOf.get(state) && state.target.index >= 0) {
      note('target read: ' + (role === undefined ? 'now free' : 'now held by another unit'));
    }

    return role !== undefined && requiredNamed(game.roles, role).attributes[trait];
  }
}

/**
 * Whether the player's heading and facing disagree, which swaps the left and right of an attack he goes
 * on with: a heading to the left disagrees with facing right, a heading to the right with facing left.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === UnitDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}
