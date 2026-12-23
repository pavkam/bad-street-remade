import type { Hit } from './hit.js';
import type { Attributes, EnemyLines, Portrait } from './enemies/index.js';
import type { UnitSize } from './unit-size.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { UnitSpawn } from './entry.js';
import type { Image } from '../rendering/index.js';
import { type Pose, posePictures, type PoseSheet } from './shared/pose-sheet.js';
import type { UnitFactory } from './unit.js';
import { dribbler } from './enemies/dribbler.js';
import { bulldog, niceDog } from './enemies/bulldog.js';
import { bruiser } from './enemies/bruiser.js';
import { gorilla } from './enemies/gorilla.js';
import { brute, exclamation, granny } from './enemies/granny.js';
import { blackBelt } from './enemies/black-belt.js';
import { thug } from './enemies/thug.js';
import { biker } from './enemies/biker.js';
import { player } from './player.js';
import { shorty } from './enemies/shorty.js';
import { bombDrop } from './enemies/bomb-drop.js';
import { banana } from './projectiles/banana.js';
import { basketball } from './projectiles/basketball.js';
import { grannyPurse } from './projectiles/granny-purse.js';
import { bomb } from './props/bomb.js';
import { businessman } from './enemies/businessman.js';
import { brickPhone } from './projectiles/brick-phone.js';
import { damnKids, oldMan } from './enemies/old-man.js';
import { cat, goodKitty } from './enemies/cat.js';
import { catLady, hereKitty } from './enemies/cat-lady.js';
import { girlName, pimp } from './enemies/pimp.js';
import { streetGirl } from './enemies/street-girl.js';
import { stiletto } from './projectiles/stiletto.js';
import { flyingHeart } from './props/flying-heart.js';

/** One kind of unit: the factory that builds it and the size its pictures need in the street. */
export type FamilyKind = {
  readonly hits?: Readonly<Record<string, Hit>>;
  readonly unit: UnitFactory;
  readonly size: UnitSize;
  /** What differs from `DEFAULT_ATTRIBUTES`, besides the size. */
  readonly attributes?: Partial<Attributes>;
  /** Its small talk. */
  readonly lines?: EnemyLines;
  /** Its face on the status panel. */
  readonly portrait?: Portrait;
} & (
  | {
      /**
       * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
       * thug's pictures names `'thug'` and gets its poses and reaction poses.
       */
      readonly sheet?: string;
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
 * name). An authored street supplies its own units. The game can also supply shared families.
 */
export interface UnitFamily {
  /** Other definitions needed by these units, including shared effects. */
  readonly companions?: readonly UnitFamily[];
  readonly kinds: Readonly<Record<string, FamilyKind>>;
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  /**
   * The bitmaps of the sheets the family's kinds bring, by the pose's `image` name
   * (`hopper/walk`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, Image>>;
}

/**
 * Stable order for the shipped artwork and entrance tables. The geometry probes
 * select poses by index in this list. A street's own units never need an entry here.
 */
export const FAMILIES: readonly UnitFamily[] = [
  player,
  thug,
  dribbler,
  basketball,
  granny,
  grannyPurse,
  gorilla,
  banana,
  bulldog,
  blackBelt,
  bruiser,
  biker,
  shorty,
  bombDrop,
  // The bubbles their speakers declare.
  exclamation,
  niceDog,
  brute,
  damnKids,
  goodKitty,
  hereKitty,
  girlName,
  flyingHeart,
  bomb,
  // New families go last: the reference captures in tests/pins draw from this list by place.
  businessman,
  brickPhone,
  oldMan,
  cat,
  catLady,
  pimp,
  streetGirl,
  stiletto,
];

// The artwork build reads only the sheets supplied by each kind.
export const unitPoses: Readonly<Record<string, PoseSheet<string>>> = Object.fromEntries(
  FAMILIES.flatMap(({ kinds }) =>
    Object.entries(kinds).flatMap(([name, { poses }]) => (poses ? [[name, poses] as const] : [])),
  ),
);

/** Pose sheets that belong to no kind: any unit may show their poses. */
export const sharedSheets = { fightCloud: fightCloudSheet } as const;

/** All shipped pose pictures and animation frames, including shared effects. */
export const spriteFiles: readonly string[] = [
  ...Object.values(unitPoses),
  ...Object.values(sharedSheets),
]
  .flatMap((sheet) => Object.values<Pose>(sheet.poses))
  .flatMap(posePictures);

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
