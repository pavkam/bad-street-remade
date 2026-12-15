/**
 * The places a pose can be hit, named where the picture shows the shape. A pose's body is a span
 * across (`near` to `far` from the origin along the facing) and a band up (`floor` to `ceiling`
 * above the ground line), all in world units. Poses whose body is none of these state their own
 * numbers; a body that looks alike is not a reason to share it unless the picture shows the same
 * thing.
 */
import type { PoseGeometry } from './pose-sheet.js';

export type Hurt = PoseGeometry['hurt'];

/** How far across a body reaches. */
export const Span = {
  /** A body at full width: the span of most standing, walking and rolling figures. */
  broad: { near: 10, far: 34 },
} as const;

/** How high a body reaches. */
export const Band = {
  /** An upright figure: from the knees to the top of the head. */
  standing: { floor: 24, ceiling: 80 },
  /** A figure low to the ground: lying, rolling or on all fours. */
  low: { floor: 24, ceiling: 40 },
  /** A figure curled up from the ground to its full height, as the mafioso is when thrown. */
  curled: { floor: 0, ceiling: 82 },
} as const;

/** A body of the span and band given. */
export function body(
  span: Pick<Hurt, 'near' | 'far'>,
  band: Pick<Hurt, 'floor' | 'ceiling'>,
): Hurt {
  return { ...span, ...band };
}

/**
 * No hit lands: the box lies beyond the reach of every hit, a picture only (the original's byte 128
 * across and 127 up, in world units: twice them). Blades, balls, props and the like.
 */
export const UNTOUCHABLE: Hurt = { near: 256, far: 256, floor: 254, ceiling: 254 };
