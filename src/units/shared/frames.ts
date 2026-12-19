import { simulationSteps } from '../../timing.js';
import { validateBoolean, validateInteger, validateNumber, validateObject } from '../../utils.js';
import type { PoseRef } from './pose-sheet.js';

/** One pose in a move. Time and travel are independent of the display resolution and refresh rate. */
export interface UnitFrame {
  readonly pose: PoseRef;
  /** How long to show the pose. Omit for one simulation turn. */
  readonly milliseconds?: number;
  /** Height gained at the start of this step. Negative values drop the unit. */
  readonly shift?: number;
  /** Return directly to ground level. */
  readonly ground?: boolean;
  /** Travel along the facing direction at this speed until another step changes it. */
  readonly unitsPerSecond?: number;
  /** Halt any movement inherited from a previous pose. */
  readonly stop?: boolean;
}

/** A frame, optionally preceded by a horizontal shift in the unit's facing. */
export interface ShiftedFrame {
  readonly frame: UnitFrame;
  /** Nudge in world units applied just before the pose is shown; positive is forward. Absent means no nudge. */
  readonly shiftBefore?: number;
}

/** Describe a pose in world units and milliseconds. A unit schedules it when the move plays. */
export function step(pose: PoseRef, options: Omit<UnitFrame, 'pose'> = {}): UnitFrame {
  validateObject(options, 'options');

  const { milliseconds, unitsPerSecond, shift, ground, stop } = options;

  if (milliseconds !== undefined) {
    validateInteger(milliseconds, 'milliseconds', 1);
  }

  if (shift !== undefined) {
    validateInteger(shift, 'shift', Number.MIN_SAFE_INTEGER);
  }

  if (unitsPerSecond !== undefined) {
    validateNumber(unitsPerSecond, 'unitsPerSecond');
  }

  if (stop !== undefined) {
    validateBoolean(stop, 'stop');
  }

  if (ground !== undefined) {
    validateBoolean(ground, 'ground');
  }

  if (stop && unitsPerSecond !== undefined) {
    throw new TypeError('stop excludes unitsPerSecond');
  }

  if (ground && shift !== undefined) {
    throw new TypeError('ground excludes shift');
  }

  return { ...options, pose };
}

/**
 * A hop: the height gained on each update on the way up, a pause in milliseconds (one update if omitted) hanging at
 * the top, then the same heights lost in reverse. It ends where it began, so it is described by its
 * climb alone.
 */
export function hop(climb: readonly number[], hangMilliseconds?: number): readonly number[] {
  const hang = hangMilliseconds === undefined ? 1 : simulationSteps(hangMilliseconds);

  return [
    ...climb,
    ...Array<number>(hang).fill(0),
    ...[...climb].reverse().map((height) => 0 - height),
  ];
}
