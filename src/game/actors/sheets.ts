import { FAMILIES } from './families.js';
import { type ActorSheets, sheetsOf } from './family-tables.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { Pose } from './shared/pose-sheet.js';

/** The sheets of the shipped game: what a game with no family of its own plays. */
export const SHIPPED_SHEETS: ActorSheets = sheetsOf(FAMILIES);

/** Every shipped actor's pose sheet by actor kind; each stands with its family. */
export const actorPoses = SHIPPED_SHEETS.poses;

/** Pose sheets that belong to no kind: any actor may show their poses. */
export const sharedSheets = { fightCloud: fightCloudSheet } as const;

/** The picture of every shipped pose: the kinds' in their order, then the shared sheets'. */
export const spriteFiles: readonly string[] = [
  ...Object.values(actorPoses),
  ...Object.values(sharedSheets),
]
  .flatMap((sheet) => Object.values<Pose>(sheet.poses))
  .flatMap(({ image }) => (image === undefined ? [] : [image]));
