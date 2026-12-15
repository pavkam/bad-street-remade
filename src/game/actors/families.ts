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
import { PLAYER_SPAWN } from './player/spawn.js';
import { PLAYER_HITS } from './player/hits.js';
import { MafiosoActor } from './mafioso/actor.js';
import { MafiosoBladeActor } from './mafioso/blade-actor.js';
import {
  MAFIOSO_BLADE_SPAWN,
  MAFIOSO_FROM_LEFT_SPAWN,
  MAFIOSO_FROM_RIGHT_SPAWN,
} from './mafioso/spawn.js';
import { MAFIOSO_HITS } from './mafioso/hits.js';
import { BasketBallerActor } from './basket-baller/actor.js';
import { BasketballActor } from './basket-baller/ball-actor.js';
import { BASKET_BALLER_SPAWN, BASKETBALL_SPAWN } from './basket-baller/spawn.js';
import { BASKET_BALLER_HITS } from './basket-baller/hits.js';
import { GrannyActor } from './granny/actor.js';
import {
  BombActor,
  FlyingHeartActor,
  GrannyPurseActor,
  InvisibleProjectileActor,
} from './props/thrown-object-actor.js';
import {
  GRANNY_FROM_LEFT_SPAWN,
  GRANNY_FROM_RIGHT_SPAWN,
  GRANNY_PURSE_SPAWN,
} from './granny/spawn.js';
import { GorillaActor } from './gorilla/actor.js';
import { GorillaAttackActor } from './gorilla/attack-actor.js';
import { GORILLA_ATTACK_SPAWN, GORILLA_SPAWN } from './gorilla/spawn.js';
import { GORILLA_HITS } from './gorilla/hits.js';
import { BulldogActor } from './bulldog/actor.js';
import { BULLDOG_SPAWN } from './bulldog/spawn.js';
import { BULLDOG_HITS } from './bulldog/hits.js';
import { KarateGuyActor } from './karate/actor.js';
import { KarateHandsActor } from './karate/hands-actor.js';
import { KARATE_GUY_SPAWN, KARATE_HANDS_SPAWN } from './karate/spawn.js';
import { KARATE_HITS } from './karate/hits.js';
import { FattyActor } from './fatty/actor.js';
import { FATTY_SPAWN } from './fatty/spawn.js';
import { FATTY_HITS } from './fatty/hits.js';
import { MotorcyclistActor } from './motorcyclist/actor.js';
import { MOTORCYCLIST_SPAWN } from './motorcyclist/spawn.js';
import { MOTORCYCLIST_HITS } from './motorcyclist/hits.js';
import { InvisibleScalperActor, ScalperActor } from './scalper/actor.js';
import { INVISIBLE_SCALPER_SPAWN, SCALPER_SPAWN } from './scalper/spawn.js';
import { SpeechBubbleActor } from './props/speech-bubble-actor.js';
import {
  BOMB_SPAWN,
  FLYING_HEART_SPAWN,
  INVISIBLE_PROJECTILE_SPAWN,
  SPEECH_BUBBLE_SPAWN,
} from './props/spawn.js';
import { PROPS_HITS } from './props/hits.js';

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
    [SpawnPreset.Player]: PLAYER_SPAWN,
  },
  hits: PLAYER_HITS,
});

const mafioso = family({
  kinds: {
    [EntityKind.Mafioso]: { actor: MafiosoActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.MafiosoBlade]: { actor: MafiosoBladeActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.MafiosoFromRight]: MAFIOSO_FROM_RIGHT_SPAWN,
    [SpawnPreset.MafiosoFromLeft]: MAFIOSO_FROM_LEFT_SPAWN,
    [SpawnPreset.MafiosoBlade]: MAFIOSO_BLADE_SPAWN,
  },
  hits: MAFIOSO_HITS,
});

const basketBaller = family({
  kinds: {
    [EntityKind.BasketBaller]: { actor: BasketBallerActor, artwork: ArtworkVariant.TallLeft },
    [EntityKind.Basketball]: { actor: BasketballActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.BasketBaller]: BASKET_BALLER_SPAWN,
    [SpawnPreset.Basketball]: BASKETBALL_SPAWN,
  },
  hits: BASKET_BALLER_HITS,
});

const granny = family({
  kinds: {
    [EntityKind.Granny]: { actor: GrannyActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.GrannyPurse]: { actor: GrannyPurseActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.GrannyFromRight]: GRANNY_FROM_RIGHT_SPAWN,
    [SpawnPreset.GrannyFromLeft]: GRANNY_FROM_LEFT_SPAWN,
    [SpawnPreset.GrannyPurse]: GRANNY_PURSE_SPAWN,
  },
});

const gorilla = family({
  kinds: {
    [EntityKind.Gorilla]: { actor: GorillaActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.GorillaAttack]: { actor: GorillaAttackActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.Gorilla]: GORILLA_SPAWN,
    [SpawnPreset.GorillaAttack]: GORILLA_ATTACK_SPAWN,
  },
  hits: GORILLA_HITS,
});

const bulldog = family({
  kinds: {
    [EntityKind.Bulldog]: { actor: BulldogActor, artwork: ArtworkVariant.LowerLeft },
  },
  spawns: {
    [SpawnPreset.Bulldog]: BULLDOG_SPAWN,
  },
  hits: BULLDOG_HITS,
});

const karate = family({
  kinds: {
    [EntityKind.KarateGuy]: { actor: KarateGuyActor, artwork: ArtworkVariant.LowerLeft },
    [EntityKind.KarateHands]: { actor: KarateHandsActor, artwork: ArtworkVariant.Prop },
  },
  spawns: {
    [SpawnPreset.KarateGuy]: KARATE_GUY_SPAWN,
    [SpawnPreset.KarateHands]: KARATE_HANDS_SPAWN,
  },
  hits: KARATE_HITS,
});

const fatty = family({
  kinds: {
    [EntityKind.Fatty]: { actor: FattyActor, artwork: ArtworkVariant.LowerLeft },
  },
  spawns: {
    [SpawnPreset.Fatty]: FATTY_SPAWN,
  },
  hits: FATTY_HITS,
});

const motorcyclist = family({
  kinds: {
    [EntityKind.Motorcyclist]: { actor: MotorcyclistActor, artwork: ArtworkVariant.FullField },
  },
  spawns: {
    [SpawnPreset.Motorcyclist]: MOTORCYCLIST_SPAWN,
  },
  hits: MOTORCYCLIST_HITS,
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
    [SpawnPreset.Scalper]: SCALPER_SPAWN,
    [SpawnPreset.InvisibleScalper]: INVISIBLE_SCALPER_SPAWN,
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
    [SpawnPreset.SpeechBubble]: SPEECH_BUBBLE_SPAWN,
    [SpawnPreset.FlyingHeart]: FLYING_HEART_SPAWN,
    [SpawnPreset.InvisibleProjectile]: INVISIBLE_PROJECTILE_SPAWN,
    [SpawnPreset.Bomb]: BOMB_SPAWN,
  },
  hits: PROPS_HITS,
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
  ...PLAYER_HITS,
  ...MAFIOSO_HITS,
  ...BASKET_BALLER_HITS,
  ...GORILLA_HITS,
  ...BULLDOG_HITS,
  ...KARATE_HITS,
  ...FATTY_HITS,
  ...MOTORCYCLIST_HITS,
  ...PROPS_HITS,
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
