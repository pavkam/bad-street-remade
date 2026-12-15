import { SCORE_INSTRUMENTS, type ScoreInstruments } from '../audio/music.js';
import {
  ArtworkVariant,
  ASSET_VARIANTS,
  type AssetVariantDefinition,
} from '../entities/artwork-rules.js';
import type { ActorSpawn } from '../entities/entry.js';
import { EntityKind } from '../entities/kinds.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { firstSpriteImage, type Pose, spritePoses } from './sheets.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  InteractionId,
  interactionTable,
  UNREFERENCED_HIT,
} from './interactions.js';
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
import {
  BombActor,
  FlyingHeartActor,
  GrannyPurseActor,
  InvisibleProjectileActor,
} from './props/thrown-object-actor.js';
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

/** One kind of actor: the class that plays it and the artwork variant its pictures occupy. */
interface ActorKind {
  readonly actor: ActorClass;
  readonly artwork: number;
}

/** What one family of actors brings to the game: its kinds, the presets it spawns and its hits. */
interface ActorFamily<Kinds extends number, Presets extends number, Hits extends number> {
  readonly kinds: Readonly<Record<Kinds, ActorKind>>;
  readonly spawns: Readonly<Record<Presets, ActorSpawn>>;
  readonly hits?: Readonly<Record<Hits, HitDefinition>>;
}

function family<Kinds extends number, Presets extends number, Hits extends number = never>(
  declaration: ActorFamily<Kinds, Presets, Hits>,
): ActorFamily<Kinds, Presets, Hits> {
  return declaration;
}

const player = family({
  kinds: {
    [EntityKind.Player]: { actor: PlayerActor, artwork: ArtworkVariant.Player },
  },
  spawns: {
    [SpawnPreset.Player]: playerSpawn,
  },
  hits: playerHits,
});

const mafioso = family({
  kinds: {
    [EntityKind.Mafioso]: { actor: MafiosoActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.MafiosoBlade]: { actor: MafiosoBladeActor, artwork: ArtworkVariant.Prop },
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
    [EntityKind.BasketBaller]: { actor: BasketBallerActor, artwork: ArtworkVariant.TallLeft },
    [EntityKind.Basketball]: { actor: BasketballActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.BasketBaller]: basketBallerSpawn,
    [SpawnPreset.Basketball]: basketBallerBall,
  },
  hits: basketBallerHits,
});

const granny = family({
  kinds: {
    [EntityKind.Granny]: { actor: GrannyActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.GrannyPurse]: { actor: GrannyPurseActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.GrannyFromRight]: grannyFromRight,
    [SpawnPreset.GrannyFromLeft]: grannyFromLeft,
    [SpawnPreset.GrannyPurse]: grannyPurse,
  },
});

const gorilla = family({
  kinds: {
    [EntityKind.Gorilla]: { actor: GorillaActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.GorillaAttack]: { actor: GorillaAttackActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.Gorilla]: gorillaSpawn,
    [SpawnPreset.GorillaAttack]: gorillaAttack,
  },
  hits: gorillaHits,
});

const bulldog = family({
  kinds: {
    [EntityKind.Bulldog]: { actor: BulldogActor, artwork: ArtworkVariant.LowerLeft },
  },
  spawns: {
    [SpawnPreset.Bulldog]: bulldogSpawn,
  },
  hits: bulldogHits,
});

const karate = family({
  kinds: {
    [EntityKind.KarateGuy]: { actor: KarateGuyActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.KarateHands]: { actor: KarateHandsActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.KarateGuy]: karateSpawn,
    [SpawnPreset.KarateHands]: karateHands,
  },
  hits: karateHits,
});

const fatty = family({
  kinds: {
    [EntityKind.Fatty]: { actor: FattyActor, artwork: ArtworkVariant.LowerLeft },
  },
  spawns: {
    [SpawnPreset.Fatty]: fattySpawn,
  },
  hits: fattyHits,
});

const motorcyclist = family({
  kinds: {
    [EntityKind.Motorcyclist]: { actor: MotorcyclistActor, artwork: ArtworkVariant.FullField },
  },
  spawns: {
    [SpawnPreset.Motorcyclist]: motorcyclistSpawn,
  },
  hits: motorcyclistHits,
});

const scalper = family({
  kinds: {
    [EntityKind.Scalper]: { actor: ScalperActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.InvisibleScalper]: {
      actor: InvisibleScalperActor,
      artwork: ArtworkVariant.LowerLeft,
    },
  },
  spawns: {
    [SpawnPreset.Scalper]: scalperSpawn,
    [SpawnPreset.InvisibleScalper]: scalperInvisible,
  },
});

const props = family({
  kinds: {
    [EntityKind.SpeechBubble]: { actor: SpeechBubbleActor, artwork: ArtworkVariant.UpperBand },
    [EntityKind.FlyingHeart]: { actor: FlyingHeartActor, artwork: ArtworkVariant.Prop },
    [EntityKind.InvisibleProjectile]: {
      actor: InvisibleProjectileActor,
      artwork: ArtworkVariant.Prop,
    },
    [EntityKind.Bomb]: { actor: BombActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.SpeechBubble]: propsSpeechBubble,
    [SpawnPreset.FlyingHeart]: propsFlyingHeart,
    [SpawnPreset.InvisibleProjectile]: propsInvisibleProjectile,
    [SpawnPreset.Bomb]: propsBomb,
  },
  hits: propsHits,
});

/** Every kind of actor; the compiler checks that none is missing. */
const KINDS: Readonly<Record<EntityKind, ActorKind>> = {
  ...player.kinds,
  ...mafioso.kinds,
  ...basketBaller.kinds,
  ...granny.kinds,
  ...gorilla.kinds,
  ...bulldog.kinds,
  ...karate.kinds,
  ...fatty.kinds,
  ...motorcyclist.kinds,
  ...scalper.kinds,
  ...props.kinds,
};

/** Every spawn preset; the compiler checks that none is missing. */
export const actorSpawns: Readonly<Record<SpawnPreset, ActorSpawn>> = {
  ...player.spawns,
  ...mafioso.spawns,
  ...basketBaller.spawns,
  ...granny.spawns,
  ...gorilla.spawns,
  ...bulldog.spawns,
  ...karate.spawns,
  ...fatty.spawns,
  ...motorcyclist.spawns,
  ...scalper.spawns,
  ...props.spawns,
};

/** Every hit by id; the compiler checks coverage. */
const HITS: Readonly<Record<InteractionId, HitDefinition>> = {
  ...playerHits,
  ...mafiosoHits,
  ...basketBallerHits,
  ...gorillaHits,
  ...bulldogHits,
  ...karateHits,
  ...fattyHits,
  ...motorcyclistHits,
  ...propsHits,
  [InteractionId.Unreferenced]: UNREFERENCED_HIT,
};

/** The built-in actor of every entity kind. */
export const ACTOR_CLASSES: Readonly<Record<EntityKind, ActorClass>> = Object.fromEntries(
  Object.entries(KINDS).map(([kind, { actor }]) => [kind, actor]),
) as Record<EntityKind, ActorClass>;

/** What the artwork and action code know about a kind: its artwork and where its sprites start. */
export interface EntityRoleDefinition {
  readonly assetVariant: number;
  /** The global sprite image a pose number 0 of this role's sprite sheet shows. */
  readonly firstFrame: number;
}

/** The roles in kind order. */
const ENTITY_ROLES: readonly EntityRoleDefinition[] = Object.values(EntityKind).map((kind) => ({
  assetVariant: KINDS[kind].artwork,
  firstFrame: firstSpriteImage(kind),
}));

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  /** Spawn presets by preset number; a game may register presets beside the built-in ones. */
  readonly spawns: Readonly<Record<number, ActorSpawn>>;
  readonly roles: readonly EntityRoleDefinition[];
  readonly frames: readonly Pose[];
  readonly interactions: readonly InteractionDefinition[];
  readonly instruments: ScoreInstruments;
}

export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  spawns: actorSpawns,
  roles: ENTITY_ROLES,
  frames: spritePoses,
  interactions: interactionTable(HITS),
  instruments: SCORE_INSTRUMENTS,
};
