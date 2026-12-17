import type { ActorSize } from './actor-size.js';
import { type ActorSheets, sheetsOf } from './cast.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { ActorSpawn } from './entry.js';
import type { Bitmap } from '../rendering/drawing.js';
import { type BuiltFamilyPictures, pictureOf } from '../rendering/drawing.js';
import type { ActorKind } from './kinds.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';
import type { FamilySounds } from '../audio/cue-book.js';
import type { HitDefinition, InteractionId } from './interactions.js';
import type { ActorClass } from './roster.js';
import { basketBaller } from './basket-baller.js';
import { bomb } from './bomb.js';
import { bulldog } from './bulldog.js';
import { fatty } from './fatty.js';
import { flyingHeart } from './flying-heart.js';
import { gorilla } from './gorilla.js';
import { granny } from './granny.js';
import { karateGuy } from './karate-guy.js';
import { mafioso } from './mafioso.js';
import { motorcyclist } from './motorcyclist.js';
import { player } from './player/player.js';
import { invisibleProjectile } from './projectile.js';
import { scalper } from './scalper.js';
import { speechBubble } from './speech-bubble.js';

/** One kind of actor: the class that plays it and the size its pictures need in the street. */
export type FamilyKind = {
  readonly actor: ActorClass;
  readonly size: ActorSize;
} & (
  | {
      /**
       * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
       * mafioso's pictures names `ActorKind.Mafioso` and gets its poses and reaction poses.
       */
      readonly sheet?: ActorKind;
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
 * What one family of actors brings to the game: its kinds (by name), the presets it spawns (by
 * name) and its hits (by interaction id). A game or test adds an enemy by passing a
 * family beside the built-in ones (`GameOptions.families`).
 */
export interface ActorFamily {
  readonly kinds: Readonly<Record<ActorKind, FamilyKind>>;
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly hits?: Readonly<Record<InteractionId, HitDefinition>>;
  /**
   * The bitmaps of the sheets the family's kinds bring, by the pose's `image` name
   * (`hopper/walk`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, Bitmap>>;
  /**
   * The cues the family brings (scores compiled from its folder) and, for each, the shipped cue it ranks
   * with; the instruments they use besides the shipped ones (cue-book.ts).
   */
  readonly sounds?: FamilySounds;
}

/** The families the original game has, in the order of their kinds. */
export const FAMILIES: readonly ActorFamily[] = [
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

/** The pictures a family brings, by image name (`badstr:pictures:<name>`, built from its folder). */
export function pictureRecord(module: BuiltFamilyPictures): Readonly<Record<string, Bitmap>> {
  return Object.fromEntries(
    Object.entries(module.pictures).map(([name, entry]) => [name, pictureOf(module, entry)]),
  );
}

/**
 * The sprite pictures a game draws: the shipped ones and the bitmaps each family brings. A picture
 * named like another is an error naming it.
 */
export function spritesWithPictures(
  shipped: ReadonlyMap<string, Bitmap>,
  families: readonly ActorFamily[],
): ReadonlyMap<string, Bitmap> {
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
