import type { UnitContext } from '../index.js';
import type { UnitState } from '../state.js';
import { character, type Character } from '../character.js';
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
export interface Enemy extends Character {
  horizontalPlayerDistance(): number;
  chance(percent: number): boolean;
  resume(): UnitBeat;
}

/** Build the shared targeting and recovery behavior. */
export function enemyUnit(game: UnitContext, state: UnitState): Enemy {
  const actor = Object.assign(character(game, state), {
    /** How far the player is along the street, in world units. */
    horizontalPlayerDistance(): number {
      return Math.abs(actor.state.seen.projectedX - actor.game.units.player.seen.projectedX);
    },

    // ---- The verbs its moves use -------------------------------------------------------------------

    /**
     * True in `percent` rolls of a hundred, from one request for a draw. The draw has 200 values, so
     * the odds come in half percents; 0 or less is never, 100 or more is always. A decision's odds
     * are written this way, never as a threshold on the draw.
     */
    chance(percent: number): boolean {
      return (
        actor.game.randomInteger(CHANCE_DRAW_VALUES) >=
        CHANCE_DRAW_VALUES - percent * DRAW_VALUES_PER_PERCENT
      );
    },

    /** Goes back to the action that was set aside and carries on where it left off. */
    resume(): UnitBeat {
      const setAside = actor.script.takeSetAside();

      actor.control.lastSelection =
        actor.control.resumeSelection ?? actor.initialBehavior(SpawnBehavior.Default);
      actor.script.restore(setAside);
      actor.removed = actor.advance(actor.services).removed;

      return UnitBeat.Pause;
    },
  });

  return actor;
}
