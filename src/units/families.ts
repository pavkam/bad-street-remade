import type { Hit } from './hit.js';
import type { Attributes } from './enemies/index.js';
import type { UnitSize } from './unit-size.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { UnitSpawn } from './entry.js';
import type { Image } from '../rendering/index.js';
import type { UnitKind } from './kinds.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';
import type { UnitFactory } from './unit.js';
import { basketBaller } from './enemies/basket-baller.js';
import { bomb, flyingHeart, speechBubble } from './props/index.js';
import { bulldog } from './enemies/bulldog.js';
import { fatty } from './enemies/fatty.js';
import { gorilla } from './enemies/gorilla.js';
import { granny } from './enemies/granny.js';
import { karateGuy } from './enemies/karate-guy.js';
import { mafioso } from './enemies/mafioso.js';
import { motorcyclist } from './enemies/motorcyclist.js';
import { player } from './player/player.js';
import { invisibleProjectile } from './projectiles/invisible-projectile.js';
import { scalper } from './enemies/scalper.js';

/** One kind of unit: the factory that builds it and the size its pictures need in the street. */
export type FamilyKind = {
  readonly hits?: Readonly<Record<string, Hit>>;
  readonly unit: UnitFactory;
  readonly size: UnitSize;
  /** What differs from `DEFAULT_ATTRIBUTES`, besides the size. */
  readonly attributes?: Partial<Attributes>;
} & (
  | {
      /**
       * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
       * mafioso's pictures names `UnitKind.Mafioso` and gets its poses and reaction poses.
       */
      readonly sheet?: UnitKind;
      readonly poses?: never;
    }
  | {
      /**
       * The pose sheet this kind brings itself (`poseSheet(folder, poses, reactions, { pictures })`);
       * its pictures are the family's `pictures`. A kind has this or `sheet`, not both.
       */
      readonly poses: PoseSheet<string>;
      readonly sheet?: never;
    }
);

/**
 * What one family of units brings to the game: its kinds (by name) and the presets it spawns (by
 * name). A game or test adds an enemy by passing a
 * family beside the built-in ones (`GameOptions.families`).
 */
export interface UnitFamily {
  readonly kinds: Readonly<Record<UnitKind, FamilyKind>>;
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  /**
   * The bitmaps of the sheets the family's kinds bring, by the pose's `image` name
   * (`hopper/walk`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, Image>>;
}

/** The game's families, in the order of their kinds. */
export const FAMILIES: readonly UnitFamily[] = [
  player,
  mafioso,
  basketBaller,
  granny,
  gorilla,
  bulldog,
  karateGuy,
  fatty,
  motorcyclist,
  scalper,
  speechBubble,
  flyingHeart,
  invisibleProjectile,
  bomb,
].map((one) => one.family());

// The artwork build reads only the sheets supplied by each kind.
export const unitPoses: Readonly<Record<UnitKind, PoseSheet<string>>> = Object.fromEntries(
  FAMILIES.flatMap(({ kinds }) =>
    Object.entries(kinds).flatMap(([name, { poses }]) => (poses ? [[name, poses] as const] : [])),
  ),
);

/** Pose sheets that belong to no kind: any unit may show their poses. */
export const sharedSheets = { fightCloud: fightCloudSheet } as const;

/** The picture of every shipped pose: the kinds' in their order, then the shared sheets'. */
export const spriteFiles: readonly string[] = [
  ...Object.values(unitPoses),
  ...Object.values(sharedSheets),
]
  .flatMap((sheet) => Object.values<Pose>(sheet.poses))
  .flatMap(({ image }) => (image === undefined ? [] : [image]));

/**
 * The sprite pictures a game draws: the shipped ones and the bitmaps each family brings. A picture
 * named like another is an error naming it.
 */
export function spritesWithPictures(
  shipped: ReadonlyMap<string, Image>,
  families: readonly UnitFamily[],
): ReadonlyMap<string, Image> {
  const brought = families.flatMap(({ pictures = {} }) => Object.entries(pictures));

  if (brought.length === 0) {
    return shipped;
  }

  const sprites = new Map(shipped);

  for (const [name, bitmap] of brought) {
    if (sprites.has(name)) {
      throw new Error(`The picture ${name} is brought twice`);
    }

    sprites.set(name, bitmap);
  }

  return sprites;
}
