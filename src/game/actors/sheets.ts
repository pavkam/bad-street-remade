import { EntityKind } from '../entities/kinds.js';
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
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';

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

/** Pose sheets that belong to no kind: any actor may show their poses. */
export const sharedSheets = { fightCloud: fightCloudSheet } as const;

/** Every pose of every sheet: the kinds' (ascending), a sheet's poses as authored, then the shared sheets'. */
const spritePoses: readonly Pose[] = [
  ...Object.values(actorPoses),
  ...Object.values(sharedSheets),
].flatMap((sheet) => Object.values<Pose>(sheet.poses));

/** The poses of the shared sheets. */
export const sharedPoses: ReadonlySet<Pose> = new Set(
  Object.values(sharedSheets).flatMap((sheet) => Object.values<Pose>(sheet.poses)),
);

/** The kind whose sheet holds each pose: a pose is one shared object, so this finds its owner. */
export const sheetOfPose: ReadonlyMap<Pose, EntityKind> = new Map(
  Object.entries(actorPoses).flatMap(([kind, sheet]) =>
    Object.values<Pose>(sheet.poses).map((pose) => [pose, kind] as const),
  ),
);

/** The pose sheet of every kind a game has, and which kind each pose belongs to. */
export interface ActorSheets {
  readonly poses: Readonly<Record<EntityKind, PoseSheet<string>>>;
  readonly sheetOfPose: ReadonlyMap<Pose, EntityKind>;
}

/** The sheets of the shipped game: what a game with no family of its own plays. */
export const SHIPPED_SHEETS: ActorSheets = { poses: actorPoses, sheetOfPose };

/** What a new entity shows before any pose is selected for it: the player's wide walk. */
export const INITIAL_POSE: Pose = actorPoses[EntityKind.Player].poses.WalkWide;

/** Every pose's bitmap. */
export const spriteFiles: readonly string[] = spritePoses.flatMap((pose) =>
  pose.image === undefined ? [] : [pose.image],
);
