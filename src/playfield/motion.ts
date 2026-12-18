import { playerAnchor, project, snapshotPose } from '../units/geometry.js';
import { moveUnit, scrollUnitLeft } from '../units/movement.js';
import type { StreetShake, StreetUnits, UnitMotion } from './index.js';
import { validateInteger, validateMethods } from '../utils.js';

/** Moves every unit each update and keeps it inside the street. */
export function unitMotion(
  units: StreetUnits,
  response: Pick<StreetShake, 'requestShakeAtStreetEdge'>,
): UnitMotion {
  validateMethods(units, 'units', 'inPlay');
  validateMethods(response, 'response', 'requestShakeAtStreetEdge');

  return {
    update,
    scrollUnitsLeft,
    advanceHorizontalMotionAndFacing,
    snapshotGeometryAndFacing,
    projectPositions,
  };

  /** One frame's update of every unit: what is seen of it, its step across the street, its projected place. */
  function update(): void {
    if (units.unitsMovedSincePicture) {
      snapshotGeometryAndFacing();
    }

    advanceHorizontalMotionAndFacing();
    units.unitsMovedSincePicture = false;
    projectPositions();
  }

  function scrollUnitsLeft(distance: number): void {
    validateInteger(distance, 'distance');

    for (const { state } of units.inPlay()) {
      scrollUnitLeft(state, distance);
    }
  }

  function advanceHorizontalMotionAndFacing(): void {
    for (const { state } of units.inPlay()) {
      const anchor = state === units.player ? units.playerAnchorAtSnapshot : undefined;

      moveUnit(state, units.unitsMovedSincePicture, anchor, response);
    }
  }

  function snapshotGeometryAndFacing(): void {
    for (const { state } of units.inPlay()) {
      snapshotPose(state);
    }

    units.playerAnchorAtSnapshot = playerAnchor(units.player);
  }

  function projectPositions(): void {
    for (const { state } of units.inPlay()) {
      state.seen.projectedX = project(state);
    }
  }
}
