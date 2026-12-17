// Where does a strike land? The probe asks the game's own geometry, so an author can see a hit's
// window against a target pose, and check that an approaching enemy cannot step over it.
// The attacker is any entity: an enemy, the player or a thrown object (its own position,
// ground row and pose), so a projectile's hit is probed the same way.
import { Game } from '../../dist/game/game.js';

const ATTACKER = 0;
const TARGET = 1;
/** Where both stand at the start, in world units. */
const ORIGIN = 200;
/** Every place the game puts a unit is on this grid. */
const PLACE_STEP = 2;
const SWEEP_UNITS = 320;
const SWEEP_ROWS = 120;

/**
 * The horizontal offsets (target minus attacker, in world units) and vertical offsets (target's
 * ground minus attacker's, in rows) at which the hit lands on the target's pose, both facing right.
 */
export function strikeWindow(
  hit,
  { attackerPose, targetPose, game = new Game({ randomInteger: () => 0 }) },
) {
  const interaction = game.cast.interactions[hit];
  const attacker = game.slots.items[ATTACKER];
  const target = game.slots.items[TARGET];

  for (const entity of [attacker, target]) {
    entity.seen.facing = 0;
    entity.facing = 0;
    entity.seen.projectedX = ORIGIN;
    entity.seen.groundRow = 128;
  }

  attacker.seen.pose = attackerPose;
  target.seen.pose = targetPose;
  const across = [];

  for (let offset = -SWEEP_UNITS; offset <= SWEEP_UNITS; offset += PLACE_STEP) {
    target.seen.projectedX = ORIGIN + offset;

    if (game.combat.reach.reachesAcross(attacker, target, interaction)) {
      across.push(offset);
    }
  }

  target.seen.projectedX = ORIGIN;
  const up = [];

  for (let rows = -SWEEP_ROWS; rows <= SWEEP_ROWS; rows++) {
    target.seen.groundRow = 128 + rows;

    if (game.combat.reach.reachesInHeight(attacker, target, interaction)) {
      up.push(rows);
    }
  }

  return { across, up };
}

/** The width in world units of the span of offsets, or 0 for a strike that never lands. */
export function spanOf(offsets) {
  return offsets.length === 0 ? 0 : offsets[offsets.length - 1] - offsets[0] + PLACE_STEP;
}

/**
 * Whether a walker closing at `unitsPerUpdate` world units an update lands on the window at least
 * once: a window narrower than one step can be stepped over.
 */
export function approachLands(window, unitsPerUpdate) {
  return spanOf(window.across) >= unitsPerUpdate;
}
