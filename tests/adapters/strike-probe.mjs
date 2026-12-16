// Where does a strike land? The probe asks the game's own geometry, so an author can see a hit's
// window against a target pose, and check that an approaching enemy cannot step over it.
// The attacker is any entity: an enemy, the player or a thrown object (its own position,
// ground row and pose), so a projectile's hit is probed the same way.
import { projectedFromPixels } from './recorded/projected.mjs';
import { GameComponents } from '../../dist/game/components.js';

const ATTACKER = 0;
const TARGET = 1;
const WORLD_UNITS_PER_PIXEL = 2;
const SWEEP_PIXELS = 160;
const SWEEP_ROWS = 120;

/**
 * The horizontal offsets (target minus attacker, in world units) and vertical offsets (target's
 * ground minus attacker's, in rows) at which the hit lands on the target's pose, both facing right.
 */
export function strikeWindow(
  hit,
  { attackerPose, targetPose, game = new GameComponents({ randomInteger: () => 0 }) },
) {
  const interaction = game.actorContext.interactions[hit];
  const attacker = game.entities.items[ATTACKER];
  const target = game.entities.items[TARGET];

  for (const entity of [attacker, target]) {
    entity.seen.facing = 0;
    entity.facing = 0;
    entity.seen.projectedX = projectedFromPixels(100);
    entity.seen.groundRow = 128;
  }

  attacker.seen.pose = attackerPose;
  target.seen.pose = targetPose;
  const across = [];

  for (let pixels = -SWEEP_PIXELS; pixels <= SWEEP_PIXELS; pixels++) {
    target.seen.projectedX = projectedFromPixels(100 + pixels);

    if (game.geometry.overlapsEntityInteractionHorizontally(attacker, target, interaction)) {
      across.push(pixels * WORLD_UNITS_PER_PIXEL);
    }
  }

  target.seen.projectedX = projectedFromPixels(100);
  const up = [];

  for (let rows = -SWEEP_ROWS; rows <= SWEEP_ROWS; rows++) {
    target.seen.groundRow = 128 + rows;

    if (game.geometry.overlapsEntityInteractionVertically(attacker, target, interaction)) {
      up.push(rows);
    }
  }

  return { across, up };
}

/** The width in world units of the span of offsets, or 0 for a strike that never lands. */
export function spanOf(offsets) {
  return offsets.length === 0
    ? 0
    : offsets[offsets.length - 1] - offsets[0] + WORLD_UNITS_PER_PIXEL;
}

/**
 * Whether a walker closing at `unitsPerUpdate` world units an update lands on the window at least
 * once: a window narrower than one step can be stepped over.
 */
export function approachLands(window, unitsPerUpdate) {
  return spanOf(window.across) >= unitsPerUpdate;
}
