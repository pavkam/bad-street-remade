import { isLeftOf } from '../streets/landmarks.js';
import { Facing, facingOf, headingOf, oppositeFacing, UnitDirection } from './facing.js';
import { partnerOf, type UnitState } from './state.js';
import { RULE_GRID_UNITS, worldCoordinate } from './world.js';

/**
 * How far a partner's bearing point lies from its projected x: this many world units ahead
 * when facing right and as many behind when facing left: 33 scene columns, which are 66 world units.
 */
const PARTNER_BEARING_COLUMNS = 33;
const PARTNER_BEARING_UNITS = PARTNER_BEARING_COLUMNS * RULE_GRID_UNITS;

/**
 * The ways a unit turns. A unit has a facing (the side its picture looks to) and a heading (the way
 * it walks); each way says which of the two it sets, and from what.
 */
export type Turn =
  /** Faces along its heading. */
  | 'forward'
  /** Faces against its heading. */
  | 'backward'
  /** Faces its partner, and heads that way. */
  | 'partner'
  /** Faces the point a fixed distance ahead of its partner (its bearing), and heads that way. */
  | 'partner-bearing'
  /** Takes the heading of whoever struck it. */
  | 'attacker-direction'
  /** Takes the heading of whoever struck it, and faces the attacker. */
  | 'attacker'
  /** Faces against its heading, and heads that way. */
  | 'reverse'
  /** Faces left, and heads left. */
  | 'left';

/** Turns the unit in `state`; its picture is redrawn whether or not the side changed. */
export function turn(state: UnitState, toward: Turn): void {
  switch (toward) {
    case 'attacker-direction':
    case 'attacker':
      state.direction = state.blow.direction;

      if (toward === 'attacker') {
        state.facing = oppositeFacing(facingOf(state.blow.direction));
      }

      break;
    case 'forward':
    case 'backward': {
      const forward = facingOf(state.direction);

      state.facing = toward === 'backward' ? oppositeFacing(forward) : forward;
      break;
    }

    case 'left':
    case 'reverse':
      state.facing =
        toward === 'left' || state.direction === UnitDirection.Right ? Facing.Left : Facing.Right;
      state.direction = headingOf(state.facing);
      break;
    case 'partner':
    case 'partner-bearing': {
      // It faces left unless it is left of that place on the ring (`isLeftOf`).
      const partner = partnerOf(state);
      // A bearing past the world's end aims at the other end of the ring.
      const targetX =
        toward === 'partner-bearing'
          ? worldCoordinate(
              partner.seen.projectedX +
                (partner.facing === Facing.Right ? PARTNER_BEARING_UNITS : -PARTNER_BEARING_UNITS),
            )
          : partner.seen.projectedX;

      state.facing = isLeftOf(state.seen.projectedX, targetX) ? Facing.Right : Facing.Left;
      state.direction = headingOf(state.facing);
      break;
    }
  }

  state.poseChanged = true;
}
