import { ArtworkVariant, type AssetVariantDefinition } from '../entities/artwork-rules.js';
import type { ActorSpawn } from '../entities/entry.js';
import { EntityKind } from '../entities/kinds.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { CombatantActor } from './combatant.js';
import { actorPoses } from './sheets.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  InteractionId,
  interactionTable,
  UNREFERENCED_HIT,
} from './interactions.js';
import type { ActorClass, ActorClasses } from './registry.js';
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
export interface ActorKind {
  readonly actor: ActorClass;
  readonly artwork: AssetVariantDefinition;
  /**
   * The kind whose pose sheet this kind shows (itself when absent): a new enemy that wears the
   * mafioso's pictures names `EntityKind.Mafioso` and gets its poses and reaction poses.
   */
  readonly sheet?: number;
}

/**
 * What one family of actors brings to the game: its kinds (by entity kind), the presets it spawns
 * (by preset number) and its hits (by interaction id). A game or test adds an enemy by passing a
 * family beside the built-in ones (`GameComponentsOptions.families`).
 */
export interface ActorFamily {
  readonly kinds: Readonly<Record<number, ActorKind>>;
  readonly spawns: Readonly<Record<number, ActorSpawn>>;
  readonly hits?: Readonly<Record<number, HitDefinition>>;
}

function family(declaration: ActorFamily): ActorFamily {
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

/** What the artwork and action code know about a kind: its artwork and where its sprites start. */
export interface EntityRoleDefinition {
  readonly artwork: AssetVariantDefinition;
  /** The kind whose pose sheet this role shows (its own kind unless it wears another's pictures). */
  readonly sheet: number;
}

/** The actor class of every entity kind of `families`, by kind. */
export function actorClassesOf(families: readonly ActorFamily[]): ActorClasses {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(([kind, { actor }]) => [kind, actor] as const),
    ),
  );
}

/**
 * Rejects a set of families that cannot be told apart at run time, with a message naming what
 * clashes: a kind, a spawn preset or a hit claimed twice, a spawn object registered under two
 * presets (a scenario finds its preset by that object), or a gap in the kind numbers.
 */
/** The poses the standard exit and walk show, which a sheet declares as reaction roles. */
const STANDARD_WALK_ROLES = ['stance', 'walkSecond', 'walkThird'] as const;

/**
 * An actor that does not choose its own timeout response walks off with the standard exit, which
 * plays the stride of the stance and the two walk poses of the sheet it wears.
 */
function checkStandardExit(kind: number, { actor, sheet }: ActorKind): void {
  const walksOff =
    actor.prototype instanceof CombatantActor &&
    actor.prototype.timeoutResponse === CombatantActor.prototype.timeoutResponse;
  // A sheet number a family invents has no sheet here yet; its poses are checked where they load.
  const wearing = actorPoses[(sheet ?? kind) as keyof typeof actorPoses] as
    (typeof actorPoses)[keyof typeof actorPoses] | undefined;
  const declared: Readonly<Partial<Record<string, unknown>>> = wearing?.reactions ?? {};
  const missing = STANDARD_WALK_ROLES.filter((role) => declared[role] === undefined);

  if (walksOff && missing.length > 0) {
    throw new RangeError(
      `Entity kind ${String(kind)} leaves by the standard exit, which shows the ${missing.join(' and ')} poses of its sheet: declare them as the third argument of poseSheet`,
    );
  }
}

export function checkFamilies(families: readonly ActorFamily[]): void {
  const kinds = new Set<number>();
  const presets = new Map<number, ActorSpawn>();
  const presetOfSpawn = new Map<ActorSpawn, number>();
  const hits = new Set<number>();

  for (const { kinds: own, spawns, hits: ownHits = {} } of families) {
    for (const [key, entry] of Object.entries(own)) {
      const kind = Number(key);

      if (kinds.has(kind)) {
        throw new RangeError(`Entity kind ${String(kind)} is registered by two families`);
      }

      checkStandardExit(kind, entry);

      kinds.add(kind);
    }

    for (const [key, spawn] of Object.entries(spawns)) {
      const preset = Number(key);
      const other = presetOfSpawn.get(spawn);

      if (presets.has(preset)) {
        throw new RangeError(`Spawn preset ${key} is registered by two families`);
      }

      if (other !== undefined) {
        throw new RangeError(
          `One spawn object is registered as presets ${String(other)} and ${key}; give each preset its own, as a scenario finds the preset by the object`,
        );
      }

      presets.set(preset, spawn);
      presetOfSpawn.set(spawn, preset);
    }

    for (const hit of Object.keys(ownHits).map(Number)) {
      if (hits.has(hit)) {
        throw new RangeError(`Hit ${String(hit)} is registered by two families`);
      }

      hits.add(hit);
    }
  }

  for (let kind = 0; kind < kinds.size; kind++) {
    if (!kinds.has(kind)) {
      throw new RangeError(
        `Entity kinds must be numbered without a gap: kind ${String(kind)} is missing (the next free kind is nextKind)`,
      );
    }
  }
}

/** The roles of `families` in kind order (the kinds must be numbered without a gap). */
export function rolesOf(families: readonly ActorFamily[]): readonly EntityRoleDefinition[] {
  const roles: EntityRoleDefinition[] = [];

  for (const { kinds } of families) {
    for (const [kind, { artwork, sheet }] of Object.entries(kinds)) {
      const poses = sheet ?? Number(kind);

      roles[Number(kind)] = {
        artwork,
        sheet: poses,
      };
    }
  }

  return roles;
}

/** The names a family wants numbers for: its kinds, spawn presets and hits. */
export interface FamilyNames<
  Kind extends string = string,
  Preset extends string = string,
  Hit extends string = string,
> {
  readonly kinds?: readonly Kind[];
  readonly presets?: readonly Preset[];
  readonly hits?: readonly Hit[];
}

/** The numbers `claimIds` hands out, by name. */
export interface FamilyIds<
  Kind extends string = string,
  Preset extends string = string,
  Hit extends string = string,
> {
  readonly kinds: Readonly<Record<Kind, number>>;
  readonly presets: Readonly<Record<Preset, number>>;
  readonly hits: Readonly<Record<Hit, number>>;
}

/**
 * Numbers a new family's kinds, presets and hits, in the order named, after those of `families`: a
 * family writes `ids.kinds.spark` in its moves and tables and never counts. `families` is every
 * family the game will have before this one, so claim in registration order; `checkFamilies` still
 * refuses a number two families both took.
 */
export function claimIds<
  Kind extends string = never,
  Preset extends string = never,
  Hit extends string = never,
>(
  families: readonly ActorFamily[],
  names: FamilyNames<Kind, Preset, Hit>,
): FamilyIds<Kind, Preset, Hit> {
  const numbered = <Name extends string>(
    list: readonly Name[] | undefined,
    first: number,
  ): Record<Name, number> =>
    Object.fromEntries((list ?? []).map((name, index) => [name, first + index])) as Record<
      Name,
      number
    >;

  return {
    kinds: numbered(names.kinds, nextKind(families)),
    presets: numbered(names.presets, nextPreset(families)),
    hits: numbered(names.hits, nextHit(families)),
  };
}

/** The next entity kind a family can claim: the kinds are numbered without a gap. */
export function nextKind(families: readonly ActorFamily[]): number {
  return rolesOf(families).length;
}

/** The next spawn preset number a family can claim. */
export function nextPreset(families: readonly ActorFamily[]): number {
  return Math.max(-1, ...Object.keys(spawnsOf(families)).map(Number)) + 1;
}

/** The next interaction id a family's hit can claim. */
export function nextHit(families: readonly ActorFamily[]): number {
  return interactionsOf(families).length;
}

/** Every spawn preset of `families`, by preset number. */
export function spawnsOf(families: readonly ActorFamily[]): Readonly<Record<number, ActorSpawn>> {
  return families.reduce<Record<number, ActorSpawn>>(
    (all, { spawns }) => Object.assign(all, spawns),
    {},
  );
}

/**
 * Every hit of `families` as the geometry code reads it, by interaction id. The hit no move
 * requests (`UNREFERENCED_HIT`) fills its place, which the recorded fixtures index past.
 */
export function interactionsOf(families: readonly ActorFamily[]): readonly InteractionDefinition[] {
  return interactionTable({
    [InteractionId.Unreferenced]: UNREFERENCED_HIT,
    ...families.reduce<Record<number, HitDefinition>>(
      (all, { hits }) => Object.assign(all, hits),
      {},
    ),
  });
}

/** The built-in actor of every entity kind. */
export const ACTOR_CLASSES: ActorClasses = actorClassesOf(FAMILIES);

/** The built-in spawn presets, by preset number. */
export const actorSpawns: Readonly<Record<number, ActorSpawn>> = spawnsOf(FAMILIES);
