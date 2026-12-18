import { EXIT_BAND_END_X, EXIT_BAND_START_X } from '../streets/landmarks.js';
import { BoundaryMode } from './facing.js';
import type { UnitState } from './state.js';

// What the edges of the field do to a unit (`BoundaryMode`, which the street's motion reads), and the
// band beyond them where a unit leaves.

/** Nothing keeps the unit inside the field: it may go beyond its edges. */
export function roamFreely(state: UnitState): void {
  state.boundaryMode = BoundaryMode.Free;
}

/** The unit may go beyond the edges, and comes back turned round. Every action begins so. */
export function roamAndReturn(state: UnitState): void {
  state.boundaryMode = BoundaryMode.Returning;
}

/** The unit is kept between the edges of the field. */
export function keepInsideStreet(state: UnitState): void {
  state.boundaryMode = BoundaryMode.KeptInside;
}

/** Whether the unit, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
export function isInExitBand(state: UnitState): boolean {
  const x = state.seen.projectedX;

  return x > EXIT_BAND_START_X && x < EXIT_BAND_END_X;
}
