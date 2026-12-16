import { ActorSize } from '../entities/street-room.js';
import type { ActorSpawn } from '../entities/entry.js';
import type { IndexedBitmap } from '../../resources.js';
import { EntityKind } from '../entities/kinds.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import type { FamilyNames } from './names.js';
import type { PoseSheet } from './shared/pose-sheet.js';
import type { FamilySounds } from '../audio/cue-book.js';
import type { HitDefinition, InteractionId } from './interactions.js';
import type { ActorClass } from './registry.js';
import { PlayerActor } from './player/actor.js';
import { spawn as playerSpawn } from './player/spawn.js';
import { hits as playerHits } from './player/hits.js';
import { MafiosoActor } from './mafioso/actor.js';
import { MafiosoBladeActor } from './mafioso/blade-actor.js';
import {
  blade as mafiosoBlade,
  fromLeft as mafiosoFromLeft,
  fromRight as mafiosoFromRight,
} from './mafioso/spawn.js';
import { hits as mafiosoHits } from './mafioso/hits.js';
import { BasketBallerActor } from './basket-baller/actor.js';
import { BasketballActor } from './basket-baller/ball-actor.js';
import { ball as basketBallerBall, spawn as basketBallerSpawn } from './basket-baller/spawn.js';
import { hits as basketBallerHits } from './basket-baller/hits.js';
import { GrannyActor } from './granny/actor.js';
import { GrannyPurseActor } from './granny/purse-actor.js';
import { BombActor } from './props/bomb-actor.js';
import { FlyingHeartActor } from './props/flying-heart-actor.js';
import { InvisibleProjectileActor } from './props/invisible-projectile-actor.js';
import {
  fromLeft as grannyFromLeft,
  fromRight as grannyFromRight,
  purse as grannyPurse,
} from './granny/spawn.js';
import { GorillaActor } from './gorilla/actor.js';
import { GorillaAttackActor } from './gorilla/attack-actor.js';
import { attack as gorillaAttack, spawn as gorillaSpawn } from './gorilla/spawn.js';
import { hits as gorillaHits } from './gorilla/hits.js';
import { BulldogActor } from './bulldog/actor.js';
import { spawn as bulldogSpawn } from './bulldog/spawn.js';
import { hits as bulldogHits } from './bulldog/hits.js';
import { KarateGuyActor } from './karate/actor.js';
import { KarateHandsActor } from './karate/hands-actor.js';
import { hands as karateHands, spawn as karateSpawn } from './karate/spawn.js';
import { hits as karateHits } from './karate/hits.js';
import { FattyActor } from './fatty/actor.js';
import { spawn as fattySpawn } from './fatty/spawn.js';
import { hits as fattyHits } from './fatty/hits.js';
import { MotorcyclistActor } from './motorcyclist/actor.js';
import { spawn as motorcyclistSpawn } from './motorcyclist/spawn.js';
import { hits as motorcyclistHits } from './motorcyclist/hits.js';
import { InvisibleScalperActor, ScalperActor } from './scalper/actor.js';
import { invisible as scalperInvisible, spawn as scalperSpawn } from './scalper/spawn.js';
import { SpeechBubbleActor } from './props/speech-bubble-actor.js';
import {
  bomb as propsBomb,
  flyingHeart as propsFlyingHeart,
  invisibleProjectile as propsInvisibleProjectile,
  speechBubble as propsSpeechBubble,
} from './props/spawn.js';
import { hits as propsHits } from './props/hits.js';

/** One kind of actor: the class that plays it and the size its pictures need in the street. */
export interface ActorKind {
  readonly actor: ActorClass;
  readonly size: ActorSize;
  /**
   * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
   * mafioso's pictures names `EntityKind.Mafioso` and gets its poses and reaction poses.
   */
  readonly sheet?: EntityKind;
  /**
   * The pose sheet this kind brings itself (`poseSheet(folder, poses, reactions, pictures)`); its
   * pictures are the family's `pictures`. A kind has this or `sheet`, not both.
   */
  readonly poses?: PoseSheet<string>;
}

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
   * (`hopper/walk.bmp`): exactly the pictures its poses name, no more and no fewer.
   */
  readonly pictures?: Readonly<Record<string, IndexedBitmap>>;
  /**
   * The cues the family brings (scores compiled from its folder) and, for each, the shipped cue it ranks
   * with; the instruments they use besides the shipped ones (cue-book.ts).
   */
  readonly sounds?: FamilySounds;
}

function family(declaration: ActorFamily): ActorFamily {
  return declaration;
}

const player = family({
  kinds: {
    [EntityKind.Player]: { actor: PlayerActor, size: ActorSize.Player },
  },
  spawns: {
    [SpawnPreset.Player]: playerSpawn,
  },
  hits: playerHits,
});

const mafioso = family({
  kinds: {
    [EntityKind.Mafioso]: { actor: MafiosoActor, size: ActorSize.Ordinary },
    [EntityKind.MafiosoBlade]: { actor: MafiosoBladeActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.MafiosoFromRight]: mafiosoFromRight,
    [SpawnPreset.MafiosoFromLeft]: mafiosoFromLeft,
    [SpawnPreset.MafiosoBlade]: mafiosoBlade,
  },
  hits: mafiosoHits,
});

const basketBaller = family({
  kinds: {
    [EntityKind.BasketBaller]: { actor: BasketBallerActor, size: ActorSize.Tall },
    [EntityKind.Basketball]: { actor: BasketballActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.BasketBaller]: basketBallerSpawn,
    [SpawnPreset.Basketball]: basketBallerBall,
  },
  hits: basketBallerHits,
});

const granny = family({
  kinds: {
    [EntityKind.Granny]: { actor: GrannyActor, size: ActorSize.Ordinary },
    [EntityKind.GrannyPurse]: { actor: GrannyPurseActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.GrannyFromRight]: grannyFromRight,
    [SpawnPreset.GrannyFromLeft]: grannyFromLeft,
    [SpawnPreset.GrannyPurse]: grannyPurse,
  },
});

const gorilla = family({
  kinds: {
    [EntityKind.Gorilla]: { actor: GorillaActor, size: ActorSize.Ordinary },
    [EntityKind.GorillaAttack]: { actor: GorillaAttackActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.Gorilla]: gorillaSpawn,
    [SpawnPreset.GorillaAttack]: gorillaAttack,
  },
  hits: gorillaHits,
});

const bulldog = family({
  kinds: {
    [EntityKind.Bulldog]: { actor: BulldogActor, size: ActorSize.Ordinary },
  },
  spawns: {
    [SpawnPreset.Bulldog]: bulldogSpawn,
  },
  hits: bulldogHits,
});

const karate = family({
  kinds: {
    [EntityKind.KarateGuy]: { actor: KarateGuyActor, size: ActorSize.Ordinary },
    [EntityKind.KarateHands]: { actor: KarateHandsActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.KarateGuy]: karateSpawn,
    [SpawnPreset.KarateHands]: karateHands,
  },
  hits: karateHits,
});

const fatty = family({
  kinds: {
    [EntityKind.Fatty]: { actor: FattyActor, size: ActorSize.Ordinary },
  },
  spawns: {
    [SpawnPreset.Fatty]: fattySpawn,
  },
  hits: fattyHits,
});

const motorcyclist = family({
  kinds: {
    [EntityKind.Motorcyclist]: { actor: MotorcyclistActor, size: ActorSize.Motorcyclist },
  },
  spawns: {
    [SpawnPreset.Motorcyclist]: motorcyclistSpawn,
  },
  hits: motorcyclistHits,
});

const scalper = family({
  kinds: {
    [EntityKind.Scalper]: { actor: ScalperActor, size: ActorSize.Ordinary },
    [EntityKind.InvisibleScalper]: {
      actor: InvisibleScalperActor,
      size: ActorSize.Ordinary,
    },
  },
  spawns: {
    [SpawnPreset.Scalper]: scalperSpawn,
    [SpawnPreset.InvisibleScalper]: scalperInvisible,
  },
});

const props = family({
  kinds: {
    [EntityKind.SpeechBubble]: { actor: SpeechBubbleActor, size: ActorSize.Bubble },
    [EntityKind.FlyingHeart]: { actor: FlyingHeartActor, size: ActorSize.Prop },
    [EntityKind.InvisibleProjectile]: {
      actor: InvisibleProjectileActor,
      size: ActorSize.Prop,
    },
    [EntityKind.Bomb]: { actor: BombActor, size: ActorSize.Prop },
  },
  spawns: {
    [SpawnPreset.SpeechBubble]: propsSpeechBubble,
    [SpawnPreset.FlyingHeart]: propsFlyingHeart,
    [SpawnPreset.InvisibleProjectile]: propsInvisibleProjectile,
    [SpawnPreset.Bomb]: propsBomb,
  },
  hits: propsHits,
});

/** The families the original game has, in the order of their kinds. */
export const FAMILIES: readonly ActorFamily[] = [
  player,
  mafioso,
  basketBaller,
  granny,
  gorilla,
  bulldog,
  karate,
  fatty,
  motorcyclist,
  scalper,
  props,
];
