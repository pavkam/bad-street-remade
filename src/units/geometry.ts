import { isSize, SIZE_MEASURES, UnitSize } from './unit-size.js';
import { Facing, turn, type Turn } from './facing.js';
import {
  FLOOR_ROW,
  fromFractions,
  gridPosition,
  type PoseGeometry,
  PROP_ANCHOR_ABOVE_ROW,
  RULE_GRID_UNITS,
  STREET_LEFT_EDGE,
  STREET_ROW,
  UNINITIALIZED_POSE_GEOMETRY,
  UNITS_PER_ART_PIXEL,
  worldCoordinate,
  wrapPage,
} from '../geometry.js';
import type { Pose } from './shared/pose-sheet.js';
import type { Struck } from './action.js';
import { heldStanding, heldWidth, type UnitState } from './state.js';

/** What a unit is measured by; one with no pose, by `UNINITIALIZED_POSE_GEOMETRY`. */
export function geometryOf(pose: Pose | undefined): PoseGeometry {
  return pose ?? UNINITIALIZED_POSE_GEOMETRY;
}

type ContactPoint = Pick<PoseGeometry, 'anchor'>;

function anchorOf(pose: ContactPoint | undefined): number {
  return pose?.anchor ?? UNINITIALIZED_POSE_GEOMETRY.anchor;
}

/** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
function mirrorOffset(state: UnitState, pose: ContactPoint | undefined): number {
  return heldWidth(state) - anchorOf(pose);
}

/** The same offset wrapped to the page. */
function mirrorShift(state: UnitState, pose: ContactPoint | undefined): number {
  // A negative offset is stored as a byte (-4 is 252), and the sums that follow rely on that: a mirrored
  // unit's anchors come out on the other side of its picture.
  return wrapPage(mirrorOffset(state, pose));
}

/**
 * Where the unit's origin lies for the rules (`Seen.projectedX`): its x cut down to the rule grid, plus
 * the mirror offset while it is seen facing left.
 */
export function project(state: UnitState): number {
  const x = gridPosition(state.x, RULE_GRID_UNITS);
  const offset = state.seen.facing === Facing.Left ? mirrorOffset(state, state.seen.pose) : 0;

  // Every picture is placed on the ring: one that starts left of the world's start appears at its far end.
  return worldCoordinate(x + offset);
}

/** Offset to the near street boundary of the displayed pose. */
export function measureNearAnchor(state: UnitState, pose: ContactPoint | undefined): number {
  if (state.seen.facing === Facing.Right) {
    return 0;
  }

  return mirrorShift(state, pose);
}

/** Offset to the far street boundary of the displayed pose. */
export function measureFarAnchor(state: UnitState, pose: ContactPoint | undefined): number {
  const width = state.seen.facing === Facing.Left ? heldWidth(state) : anchorOf(pose);

  // A byte: a unit with no pose has anchor 384, which reads as 128.
  return wrapPage(width);
}

/**
 * Whether the player stands on the floor row. Every unit that stands on the street row (which
 * hangs 0 above it) still has its picture marked as changed.
 */
export function updateFloorStanding(state: UnitState): void {
  const { size } = heldStanding(state);

  if (SIZE_MEASURES[size].hangsAbove !== undefined) {
    state.poseChanged = true;
  }

  // Only the player's variant stands on the floor row.
  state.onFloorRow = size === UnitSize.Player && state.y === FLOOR_ROW;
}

/** Capture the last displayed pose before movement. Turning shifts the origin across the wrap. */
export function snapshotPose(state: UnitState): void {
  const { facing, seen, y } = state;

  seen.height = y;
  seen.groundRow = state.onFloorRow ? y - (FLOOR_ROW - STREET_ROW) : y;
  seen.pose = state.shownPose;

  if (facing !== seen.facing) {
    seen.facing = facing;
    const correction = mirrorShift(state, seen.pose);

    state.x = worldCoordinate(state.x + (facing === Facing.Left ? -correction : correction));
  }
}

/** Blows each unit has started to react to, and the last one's kind. Only the drawing reads it, so it is not part of the state. */
const blowsTaken = new WeakMap<UnitState, { readonly count: number; readonly last: Struck }>();

/** How many blows the unit has started to react to; the drawing shows such a start at once. */
export function blowsTakenBy(state: UnitState): number {
  return blowsTaken.get(state)?.count ?? 0;
}

/** Whether the last of them took hold of the unit; the drawing keeps it in the hands that hold it. */
export function caughtByBlow(state: UnitState): boolean {
  return blowsTaken.get(state)?.last === 'held';
}

/** The unit starts to react to a blow. */
export function takeBlow(state: UnitState, struck: Struck): void {
  blowsTaken.set(state, { count: blowsTakenBy(state) + 1, last: struck });
}

/** Turns on the spot so far, per unit. Only the drawing reads it, so it is not part of the state. */
const spotTurns = new WeakMap<UnitState, number>();

/** How many turns on the spot the unit has made; the drawing does not ease those. */
export function spotTurnsOf(state: UnitState): number {
  return spotTurns.get(state) ?? 0;
}

/**
 * Turns a unit on the spot. A turn normally moves the origin at the next snapshot so that the pose's
 * anchor stays put (`snapshotPose`), but the two ways of a swing do not cancel out, so both sides would
 * walk off. A turn on the spot is seen at once, so no correction follows and whatever lines the unit up
 * next measures it the way it now faces.
 */
export function turnOnTheSpot(state: UnitState, toward: Turn): void {
  turn(state, toward);

  if (state.facing !== state.seen.facing) {
    spotTurns.set(state, spotTurnsOf(state) + 1);
    state.seen.facing = state.facing;
  }
}

/** The player is measured from the displayed facing until the next snapshot. */
export function playerAnchor(state: UnitState): number {
  return state.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
}

/** Keep the moving origin separate from the edges of the drawing: the current one's, or that of another `pose` in its place. */
export function spritePlacement(
  state: UnitState,
  offset = 0,
  pose = state.shownPose,
):
  | {
      image: string;
      artScale: number;
      x: number;
      bottom: number;
      turnOffset: number;
      left: number;
      top: number;
      verticalScale: number;
      mirrored: boolean;
    }
  | undefined {
  if (pose?.image === undefined) {
    return undefined;
  }

  const prop = isSize(state.standing, UnitSize.Prop);
  const x = state.x + fromFractions(state.motion.fraction);
  let y = gridPosition(state.y, UNITS_PER_ART_PIXEL);

  if (prop) {
    const anchor = gridPosition(
      wrapPage(state.seen.height - PROP_ANCHOR_ABOVE_ROW),
      UNITS_PER_ART_PIXEL,
    );

    if (anchor === 0) {
      return undefined;
    }

    y = wrapPage(anchor + PROP_ANCHOR_ABOVE_ROW);
  }

  const { drawn, artScale } = pose;
  const mirrored = state.facing !== Facing.Right;
  // Mirroring uses the standing width, which may exceed the picture's width.
  const right = worldCoordinate(
    x + (mirrored ? heldWidth(state) - drawn.bearing : drawn.bearing + drawn.width),
  );

  const top = wrapPage(y - drawn.bottomInset - offset - drawn.height);

  return {
    image: pose.image,
    artScale,
    x,
    bottom: top + drawn.height,
    turnOffset: mirrorOffset(state, pose),
    left: right - drawn.width,
    top,
    verticalScale: prop && !state.doubledLines ? artScale * 2 : artScale,
    mirrored,
  };
}
