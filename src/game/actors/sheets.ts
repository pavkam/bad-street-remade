import type { EntityKind } from '../entities/kinds.js';
import { poses as playerPoses } from './player/poses.js';
import { poses as mafiosoPoses } from './mafioso/poses.js';
import { poses as basketBallerPoses } from './basket-baller/poses.js';
import { poses as grannyPoses } from './granny/poses.js';
import { poses as gorillaPoses } from './gorilla/poses.js';
import { poses as bulldogPoses } from './bulldog/poses.js';
import { poses as karatePoses } from './karate/poses.js';
import { poses as fattyPoses } from './fatty/poses.js';
import { poses as motorcyclistPoses } from './motorcyclist/poses.js';
import { poses as scalperPoses } from './scalper/poses.js';
import { poses as propsPoses } from './props/poses.js';
import type { Pose, PoseGeometry, PoseSheet } from './shared/pose-sheet.js';

export type { Pose, PoseGeometry } from './shared/pose-sheet.js';

/** Every actor's pose sheet by entity kind; each family's sheets are authored in `./poses/`. */
export const actorPoses = {
  ...playerPoses,
  ...mafiosoPoses,
  ...basketBallerPoses,
  ...grannyPoses,
  ...gorillaPoses,
  ...bulldogPoses,
  ...karatePoses,
  ...fattyPoses,
  ...motorcyclistPoses,
  ...scalperPoses,
  ...propsPoses,
} as const satisfies Record<EntityKind, PoseSheet<string>>;

/**
 * What the game reads for a frame index that is past the end of the table: the original reads
 * frame FF's geometry from the bytes following the table. These are the values it observes.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 192,
  // The box the game hits it by: frame FF doubles to the table's pose 127, whose box this is.
  hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
  drawn: { bearing: 24, width: 0, bottomInset: 38, height: 25 },
};

/**
 * Every pose of every sheet in global image order: sheets follow one another in ascending entity
 * kind (the order object keys that are integers enumerate in, whatever order the sheets above
 * are written in), and a sheet's poses follow in pose number. The position of a pose in this list
 * is its global sprite image number, which is what the renderer is given.
 */
export const spritePoses: readonly Pose[] = Object.values(actorPoses).flatMap((sheet) =>
  Object.values<Pose>(sheet.poses),
);

/**
 * Where each pose stands in the numbering the entity still keeps (removed with it): its sheet's
 * kind, its number in the sheet and its global image number.
 */
export const poseNumbers: ReadonlyMap<
  Pose,
  { readonly kind: number; readonly local: number; readonly global: number }
> = (() => {
  const numbers = new Map<Pose, { kind: number; local: number; global: number }>();
  let global = 0;

  for (const [kind, sheet] of Object.entries(actorPoses)) {
    Object.values<Pose>(sheet.poses).forEach((pose, local) => {
      numbers.set(pose, { kind: Number(kind), local, global: global++ });
    });
  }

  return numbers;
})();

/** The bitmaps in global image order. */
export const spriteFiles: readonly string[] = spritePoses.map((pose) => pose.image);

const firstSpriteImages: Readonly<Record<number, number>> = (() => {
  const first: Record<number, number> = {};
  let next = 0;

  for (const [kind, sheet] of Object.entries(actorPoses)) {
    first[Number(kind)] = next;
    next += Object.keys(sheet.poses).length;
  }

  return first;
})();

/** The global sprite image number of pose 0 of a kind's sheet. */
export function firstSpriteImage(kind: number): number {
  const first = firstSpriteImages[kind];

  if (first === undefined) {
    throw new RangeError(`No sprite sheet for kind ${String(kind)}`);
  }

  return first;
}
