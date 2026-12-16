import type { ActorSize } from '../entities/street-room.js';
import type { ActorSpawn } from '../entities/entry.js';
import type { IndexedBitmap } from '../../resources.js';
import type { EntityKind } from '../entities/kinds.js';
import type { FamilyNames } from './names.js';
import type { PoseSheet } from './shared/pose-sheet.js';
import type { FamilySounds } from '../audio/cue-book.js';
import type { HitDefinition, InteractionId } from './interactions.js';
import type { ActorClass } from './registry.js';
import { basketBaller } from './basket-baller/basket-baller.js';
import { bulldog } from './bulldog/bulldog.js';
import { fatty } from './fatty/fatty.js';
import { gorilla } from './gorilla/gorilla.js';
import { granny } from './granny/granny.js';
import { karateGuy } from './karate/karate.js';
import { mafioso } from './mafioso/mafioso.js';
import { motorcyclist } from './motorcyclist/motorcyclist.js';
import { player } from './player/player.js';
import { props } from './props/props.js';
import { scalper } from './scalper/scalper.js';

/** One kind of actor: the class that plays it and the size its pictures need in the street. */
export type ActorKind = {
  readonly actor: ActorClass;
  readonly size: ActorSize;
} & (
  | {
      /**
       * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
       * mafioso's pictures names `EntityKind.Mafioso` and gets its poses and reaction poses.
       */
      readonly sheet?: EntityKind;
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
 * family beside the built-in ones (`GameComponentsOptions.families`).
 */
export interface ActorFamily {
  readonly kinds: Readonly<Record<EntityKind, ActorKind>>;
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly hits?: Readonly<Record<InteractionId, HitDefinition>>;
  /** The impacts, signals and behaviours the family brings beside the shipped ones (names.ts). */
  readonly names?: FamilyNames;
  /**
   * The bitmaps of the sheets the family's kinds bring, by the pose's `image` name
   * (`hopper/walk`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, IndexedBitmap>>;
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
  props,
].map((one) => one.family());
