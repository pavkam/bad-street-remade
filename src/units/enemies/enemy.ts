import type { Attributes } from './index.js';
import { requiredNamed } from '../../utils.js';
import { Character } from '../character.js';
import type { ReactionPhase } from '../reactions.js';
import { UnitBeat } from '../unit-script.js';
import { SpawnBehavior } from '../action.js';

/** Every decision asks for one draw of this many equally likely values (see `chance`). */
const CHANCE_DRAW_VALUES = 200;
/** A percent is this many of the draw's values: the draw has two for each percent. */
const DRAW_VALUES_PER_PERCENT = 2;

/**
 * An enemy: what it is like, how far the player is, the odds it decides by, and the action it set
 * aside and goes back to.
 */
export abstract class Enemy extends Character {
  /** What its kind is like: its declaration's attributes, the defaults filled in. */
  get attributes(): Attributes {
    const { role } = this.state;

    if (role === undefined) {
      throw new RangeError('A freed slot has no attributes');
    }

    return requiredNamed(this.game.roles, role).attributes;
  }

  /** How far the player is along the street, in world units. */
  horizontalPlayerDistance(): number {
    return Math.abs(this.state.seen.projectedX - this.game.slots.player.seen.projectedX);
  }

  // ---- The verbs its moves use -------------------------------------------------------------------

  /**
   * True in `percent` rolls of a hundred, from one request for a draw. The draw has 200 values, as
   * the original's has (it compared the draw with a threshold of 200 less two for each percent), so
   * the odds come in half percents; 0 or less is never, 100 or more is always. A decision's odds
   * are written this way, never as a threshold on the draw.
   */
  chance(percent: number): boolean {
    return (
      this.game.randomInteger(CHANCE_DRAW_VALUES) >=
      CHANCE_DRAW_VALUES - percent * DRAW_VALUES_PER_PERCENT
    );
  }

  /** Takes back the reaction installed for a phase. */
  stopReaction(phase: ReactionPhase): void {
    this.reactions.remove(phase);
  }

  /** Goes back to the action that was set aside and carries on where it left off. */
  resume(): UnitBeat {
    const setAside = this.script.takeSetAside();

    this.control.lastSelection =
      this.control.resumeSelection ?? this.initialBehavior(SpawnBehavior.Default);
    this.script.restore(setAside);
    this.removed = this.advance(this.services).removed;

    return UnitBeat.Pause;
  }
}
