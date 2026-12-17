import type { Attributes } from './enemies/index.js';
import type { UnitSize } from './unit-size.js';
import { sheetsOf, type UnitSheets } from './cast.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { UnitSpawn } from '../streets/entry.js';
import type { BuiltFamilyPictures } from '../artwork/index.js';
import { pictureOf } from '../artwork/pictures.js';
import type { Picture } from '../rendering/index.js';
import type { UnitKind } from './kinds.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';
import type { HitDefinition, InteractionId } from '../combat/hits.js';
import type { UnitClass } from './unit.js';
import { basketBaller } from './enemies/basket-baller.js';
import { bomb } from './props/bomb.js';
import { bulldog } from './enemies/bulldog.js';
import { fatty } from './enemies/fatty.js';
import { flyingHeart } from './props/flying-heart.js';
import { gorilla } from './enemies/gorilla.js';
import { granny } from './enemies/granny.js';
import { karateGuy } from './enemies/karate-guy.js';
import { mafioso } from './enemies/mafioso.js';
import { motorcyclist } from './enemies/motorcyclist.js';
import { player } from './player/player.js';
import { invisibleProjectile } from './projectiles/invisible-projectile.js';
import { scalper } from './enemies/scalper.js';
import { speechBubble } from './props/speech-bubble.js';

/** One kind of unit: the class that plays it and the size its pictures need in the street. */
export type FamilyKind = {
  readonly unit: UnitClass;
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
 * What one family of units brings to the game: its kinds (by name), the presets it spawns (by
 * name) and its hits (by interaction id). A game or test adds an enemy by passing a
 * family beside the built-in ones (`GameOptions.families`).
 */
export interface UnitFamily {
  readonly kinds: Readonly<Record<UnitKind, FamilyKind>>;
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  readonly hits?: Readonly<Record<InteractionId, HitDefinition>>;
  /**
   * The bitmaps of the sheets the family's kinds bring, by the pose's `image` name
   * (`hopper/walk`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, Picture>>;
}

/** The families the original game has, in the order of their kinds. */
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

/** The sheets of the shipped game: what a game with no family of its own plays. */
export const SHIPPED_SHEETS: UnitSheets = sheetsOf(FAMILIES);

/** Every shipped unit's pose sheet by unit kind; each stands with its family. */
export const unitPoses = SHIPPED_SHEETS.poses;

/** Pose sheets that belong to no kind: any unit may show their poses. */
export const sharedSheets = { fightCloud: fightCloudSheet } as const;

/** The picture of every shipped pose: the kinds' in their order, then the shared sheets'. */
export const spriteFiles: readonly string[] = [
  ...Object.values(unitPoses),
  ...Object.values(sharedSheets),
]
  .flatMap((sheet) => Object.values<Pose>(sheet.poses))
  .flatMap(({ image }) => (image === undefined ? [] : [image]));

/** The pictures a family brings, by image name (`badstr:pictures:<name>`, built from its folder). */
export function pictureRecord(module: BuiltFamilyPictures): Readonly<Record<string, Picture>> {
  return Object.fromEntries(
    Object.entries(module.pictures).map(([name, entry]) => [name, pictureOf(module, entry)]),
  );
}

/**
 * The sprite pictures a game draws: the shipped ones and the bitmaps each family brings. A picture
 * named like another is an error naming it.
 */
export function spritesWithPictures(
  shipped: ReadonlyMap<string, Picture>,
  families: readonly UnitFamily[],
): ReadonlyMap<string, Picture> {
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
