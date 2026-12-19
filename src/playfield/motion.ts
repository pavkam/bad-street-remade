import { worldCoordinate } from '../geometry.js';
import { playerAnchor, project, snapshotPose } from '../units/geometry.js';
import { moveUnit, scrollUnitLeft } from '../units/movement.js';
import type { Camera, StreetUnits, UnitMotion } from './index.js';
import { validateBoolean, validateInteger, validateMethods } from '../utils.js';

/** Moves every unit each update and keeps it inside the street. */
export function unitMotion(units: StreetUnits, camera: Camera): UnitMotion {
  validateMethods(units, 'units', 'inPlay');
  validateMethods(camera, 'camera', 'requestShakeAtStreetEdge', 'advance');

  return {
    update,
    scroll,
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

  function scroll(scrolling: boolean): void {
    validateBoolean(scrolling, 'scrolling');

    if (scrolling) {
      const distance = camera.advance();

      if (distance > 0) {
        scrollUnitsLeft(distance);
      }
    }
  }

  function scrollUnitsLeft(distance: number): void {
    validateInteger(distance, 'distance');

    for (const { state, weapon } of units.inPlay()) {
      scrollUnitLeft(state, distance);

      if (weapon) {
        weapon.x = worldCoordinate(weapon.x - distance);
      }
    }
  }

  function advanceHorizontalMotionAndFacing(): void {
    for (const { state } of units.inPlay()) {
      const anchor = state === units.player ? units.playerAnchorAtSnapshot : undefined;

      moveUnit(state, units.unitsMovedSincePicture, anchor, camera);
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
