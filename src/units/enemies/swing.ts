import {
  gridPosition,
  RULE_GRID_UNITS,
  UnitWidth,
  worldCoordinate,
  wrapPage,
} from '../../geometry.js';
import { sameIdentity } from '../action.js';
import { Facing, oppositeFacing } from '../facing.js';
import type { Hit } from '../hit.js';
import type { Unit } from '../unit.js';

/** The gorilla and Black Belt swing from the same height above their feet. */
const HAND_HEIGHT = 41;

/**
 * Reserve the shared prop space until the swing finishes. Each entry is one update
 * before the fighter acts again. A null keeps the space without delivering a hit.
 * The contact point stays where the move started and scrolls with the street.
 */
export function startSwing(
  actor: Unit,
  strokes: readonly (Hit | null)[],
  options: {
    readonly height?: number;
    /** A blast frees the space as it hits. Other moves hold it through the last picture. */
    readonly releaseOnLastStroke?: boolean;
    /** A crossing attack turns before the stroke at index `before` and goes on from the x it is given. */
    readonly crossing?: {
      readonly before: number;
      readonly returnX: (x: number, facing: Facing) => number;
    };
    /** Some swings can finish even after the fighter changes actions. */
    readonly continues?: () => boolean;
  } = {},
): boolean {
  const { state, game, control } = actor;

  if (!game.play.canUseWeapon()) {
    return false;
  }

  const command = control.lastSelection?.identity;
  const { facing } = state;
  const offset = facing === Facing.Right ? UnitWidth.onePlace : -UnitWidth.prop;
  let index = 0;
  const swing = {
    x: worldCoordinate(state.x + offset),
    get projectedX(): number {
      return gridPosition(swing.x, RULE_GRID_UNITS);
    },
    anchor: UnitWidth.prop,
    groundRow: wrapPage(state.y - (options.height ?? HAND_HEIGHT)),
    facing,
    advance(): boolean {
      const stroke = strokes[index++];

      if (
        stroke === undefined ||
        (!options.continues?.() && !sameIdentity(command, control.lastSelection?.identity))
      ) {
        return false;
      }

      if (stroke) {
        actor.strike(stroke, swing);
      }

      if (options.crossing?.before === index) {
        swing.x = options.crossing.returnX(swing.x, facing);
        swing.facing = oppositeFacing(facing);
      }

      return !options.releaseOnLastStroke || index < strokes.length;
    },
  };

  actor.weapon = swing;

  return true;
}
