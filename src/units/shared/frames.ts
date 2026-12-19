import { simulationSteps } from '../../timing.js';
import type { PoseRef } from './pose-sheet.js';

/** What a frame does to the unit's speed: halts it, leaves it, or sets it (world units per frame). */
export type UnitMotion = 'stop' | 'preserve' | { readonly speed: number };

/** One frame of a move: the pose it shows, for how long, and what it does to the unit's height and speed. */
export interface UnitFrame {
  /** Which pose the frame shows; the unit keeps the pose it resolves to (see UnitDefinition.pose). */
  readonly pose: PoseRef;
  /** Updates the frame stays on. */
  readonly hold: number;
  readonly verticalStep: number | 'ground';
  readonly motion: UnitMotion;
}

/** A frame, optionally preceded by a horizontal shift in the unit's facing. */
export interface ShiftedFrame {
  readonly frame: UnitFrame;
  /** Nudge in world units applied just before the pose is shown; positive is forward. Absent means no nudge. */
  readonly shiftBefore?: number;
}

/** How a step of a move holds, shifts and moves its pose. */
interface StepOptions {
  /** Pose duration in milliseconds, defaulting to one simulation step. */
  readonly milliseconds?: number;
  /** Height the unit gains for this step (a negative number is a drop), and it accumulates (see the guide's "Jumping"). */
  readonly shift?: number;
  /** Drop the unit back to ground level. */
  readonly ground?: true;
  /** Set the unit's sideways speed, in world units per frame. */
  readonly speed?: number;
  /** Halt the unit. Without `speed` or `stop` it keeps the speed it has. */
  readonly stop?: true;
}

/** One step of a move: show `pose`, holding, shifting and moving it as the options say. */
export function step(pose: PoseRef, options: StepOptions = {}): UnitFrame {
  const { milliseconds, shift = 0, ground, speed, stop } = options;
  const hold = milliseconds === undefined ? 1 : simulationSteps(milliseconds);
  const motion: UnitMotion =
    speed !== undefined ? { speed } : stop === undefined ? 'preserve' : 'stop';

  return { pose, hold, verticalStep: ground === undefined ? 0 - shift : 'ground', motion };
}

/** The `speed`/`stop` options that give a step the same motion as `motion`. */
export function motionOptions(motion: UnitMotion): Pick<StepOptions, 'speed' | 'stop'> {
  if (motion === 'stop') {
    return { stop: true };
  }

  return typeof motion === 'object' ? { speed: motion.speed } : {};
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
