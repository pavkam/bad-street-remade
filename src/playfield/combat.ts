import { Facing } from '../units/facing.js';
import { geometryOf } from '../units/geometry.js';
import type { Seen } from '../units/state.js';
import { HIT_SEAM_X, worldCoordinate, wrapPage } from '../geometry.js';

import type { Unit } from '../units/unit.js';
import type { Hit, StrikeOrigin } from '../units/hit.js';
import type { UnitSignal } from '../units/signal.js';
import { HoldState } from '../units/hold.js';
import type { StreetUnits } from './index.js';

/** Resolve contacts in play order. Only single-target moves select a victim for a follow-up. */
export function strike(units: StreetUnits, actor: Unit, hit: Hit, origin?: StrikeOrigin): boolean {
  let landed = false;

  for (const target of units.inPlay()) {
    if (target === actor || !actor.canStrike(target, hit) || !target.acceptsHit(hit, actor)) {
      continue;
    }

    if (!reaches(origin ?? actor.state.seen, target.state.seen, hit)) {
      continue;
    }

    // He is in reach, but his head is not: the move does nothing to him, and he knows it was tried.
    if (hit.atHead === true && target.isHeadOutOfReach()) {
      target.whenHeadMissed(actor);

      continue;
    }

    if (actor.state === units.player && !landed) {
      units.opponent = target.state;
    }

    // Reactions inspect the previous partner. Only then link the victim to the attacker.
    target.receiveHit(actor, hit, origin);
    actor.becomePartnerOf(target);
    landed = true;

    if (hit.targets !== 'all') {
      actor.state.holdState = HoldState.Selected;
      actor.state.target = target.state;

      break;
    }
  }

  return landed;
}

/** Deliver a signal to every listener before moving the sender into its active hold. */
export function broadcast(units: StreetUnits, actor: Unit, signal: UnitSignal): void {
  for (const listener of units.inPlay()) {
    if (listener !== actor && listener.hearsSignal(signal, actor)) {
      listener.receiveSignal(actor, signal);
    }
  }

  actor.state.holdState = HoldState.Active;
}

/** Test the pose and position shown at the last render, even if a unit moved during this update. */
export function reaches(attacker: Seen | StrikeOrigin, target: Seen, hit: Hit): boolean {
  return reachesAcross(attacker, target, hit) && reachesInHeight(attacker, target, hit);
}

/**
 * Measure signed distances from the pose's origin in the direction it faces. The world wraps at
 * 512 units. A strike across the seam has its low bound above its high bound and never matches.
 */
function horizontalExtent(
  seen: Seen | StrikeOrigin,
  { near, far }: Pick<Hit, 'near' | 'far'>,
): { low: number; high: number } {
  const origin = worldCoordinate(seen.projectedX - HIT_SEAM_X);

  if (seen.facing === Facing.Right) {
    return { low: worldCoordinate(origin + near), high: worldCoordinate(origin + far) };
  }

  const mirrored = worldCoordinate(
    origin + ('anchor' in seen ? seen.anchor : geometryOf(seen.pose).anchor),
  );

  return { low: worldCoordinate(mirrored - far), high: worldCoordinate(mirrored - near) };
}

/** The horizontal span in which the target can be hit. */
export function hurtExtentOf(target: Seen): { low: number; high: number } {
  return horizontalExtent(target, geometryOf(target.pose).hurt);
}

/** Test the edge of the hurt box facing the attacker. The far end of the strike is exclusive. */
export function reachesAcross(
  attacker: Seen | StrikeOrigin,
  target: Seen,
  hit: Pick<Hit, 'near' | 'far'>,
): boolean {
  const { low, high } = horizontalExtent(attacker, hit);
  const hurt = hurtExtentOf(target);
  // Compare projected positions directly, even where facing is determined across the seam.
  const edge = target.projectedX < attacker.projectedX ? hurt.high : hurt.low;

  return edge >= low && edge < high;
}

/** Heights count up from the ground, while screen rows count down and wrap at 256. */
export function reachesInHeight(
  attacker: Seen | StrikeOrigin,
  target: Seen,
  hit: Pick<Hit, 'top' | 'bottom'>,
): boolean {
  const { floor, ceiling } = geometryOf(target.pose).hurt;
  const ground = target.groundRow;
  const lowEdge = wrapPage(ground - floor);
  // The upper edge includes one extra row unless the lower edge wrapped.
  const highEdge = wrapPage(ground - ceiling - (ground >= floor ? 1 : 0));
  const top = wrapPage(attacker.groundRow - hit.top);
  const bottom = wrapPage(attacker.groundRow - hit.bottom);

  if (top <= bottom) {
    return bottom >= highEdge && top <= lowEdge;
  }

  // A range that crosses the wrap covers both ends of the page.
  return top <= lowEdge || bottom >= highEdge;
}
