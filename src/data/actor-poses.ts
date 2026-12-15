import { EntityKind } from '../game/entities/kinds.js';
import { playerPoses } from '../game/actors/player/poses.js';
import { mafiosoPoses } from '../game/actors/mafioso/poses.js';
import { basketBallerPoses } from '../game/actors/basket-baller/poses.js';
import { grannyPoses } from '../game/actors/granny/poses.js';
import { gorillaPoses } from '../game/actors/gorilla/poses.js';
import { bulldogPoses } from '../game/actors/bulldog/poses.js';
import { karatePoses } from '../game/actors/karate/poses.js';
import { fattyPoses } from '../game/actors/fatty/poses.js';
import { motorcyclistPoses } from '../game/actors/motorcyclist/poses.js';
import { scalperPoses } from '../game/actors/scalper/poses.js';
import { propsPoses } from '../game/actors/props/poses.js';
import {
  FIRST_ABSOLUTE_SELECTOR,
  type Pose,
  type PoseGeometry,
  type PoseSheet,
} from './poses/sheet.js';

export {
  FIRST_ABSOLUTE_SELECTOR,
  ReactionSlot,
  type Pose,
  type PoseGeometry,
} from './poses/sheet.js';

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
  hurt: { near: 12, far: 20, floor: 25, ceiling: 30 },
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

/** The global sprite image number of a kind's pose; moves use the pose number local to the sheet. */
function spriteImageNumber<Kind extends keyof typeof actorPoses>(
  kind: Kind,
  pose: keyof (typeof actorPoses)[Kind]['frames'],
): number {
  const local = (actorPoses[kind].frames as Record<string, number>)[pose as string];

  return firstSpriteImage(kind) + (local ?? 0);
}

/**
 * An absolute selector is the drawing's global image number plus this offset. The absolute range
 * starts at the first mafioso curl (`CurledForward`, the first drawing any actor borrows from
 * another sheet), so that drawing's selector is `FIRST_ABSOLUTE_SELECTOR`; this is 44 with the
 * sheets as they are.
 */
export const ABSOLUTE_SELECTOR_OFFSET =
  FIRST_ABSOLUTE_SELECTOR - spriteImageNumber(EntityKind.Mafioso, 'CurledForward');

/** The selector that shows `pose` of any sheet on any actor (for poses outside the actor's own sheet). */
export function absoluteSelector<Kind extends keyof typeof actorPoses>(
  kind: Kind,
  pose: keyof (typeof actorPoses)[Kind]['frames'],
): number {
  return spriteImageNumber(kind, pose) + ABSOLUTE_SELECTOR_OFFSET;
}
