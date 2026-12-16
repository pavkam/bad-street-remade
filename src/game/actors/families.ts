import { ArtworkVariant, type AssetVariantDefinition } from '../entities/artwork-rules.js';
import type { ActorSpawn } from '../entities/entry.js';
import type { IndexedBitmap } from '../../resources.js';
import { EntityKind } from '../entities/kinds.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { CombatantActor } from './combatant.js';
import { actorPoses, type ActorSheets, SHIPPED_SHEETS, spriteFiles } from './sheets.js';
import { type FamilyNames, knownNamesOf, SHIPPED_NAMES } from './names.js';
import type { PoseSheet } from './shared/pose-sheet.js';
import type { FamilyCue, FamilySounds } from '../audio/cue-book.js';
import { SCORE_INSTRUMENTS, type ScoreInstruments } from '../audio/music.js';
import { CUE_PRIORITIES, SoundCueId } from '../audio/sound-cues.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  type InteractionId,
  interactionTable,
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

/** One kind of actor: the class that plays it and the artwork variant its pictures occupy. */
export interface ActorKind {
  readonly actor: ActorClass;
  readonly artwork: AssetVariantDefinition;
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
  readonly sheet: EntityKind;
}

/** The actor class of every entity kind of `families`, by kind. */
export function actorClassesOf(families: readonly ActorFamily[]): ActorClasses {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(([kind, { actor }]) => [kind, actor] as const),
    ),
  );
}

/** The poses the standard exit and walk show, which a sheet declares as reaction roles. */
const STANDARD_WALK_ROLES = ['stance', 'walkSecond', 'walkThird'] as const;

/**
 * An actor that does not choose its own timeout response walks off with the standard exit, which
 * plays the stride of the stance and the two walk poses of the sheet it wears.
 */
function checkStandardExit(
  kind: EntityKind,
  { actor, sheet }: ActorKind,
  sheets: ActorSheets,
): void {
  const walksOff =
    actor.prototype instanceof CombatantActor &&
    actor.prototype.timeoutResponse === CombatantActor.prototype.timeoutResponse;
  // A sheet number a family invents has no sheet here yet; its poses are checked where they load.
  const wearing = sheets.poses[sheet ?? kind];
  const declared: Readonly<Partial<Record<string, unknown>>> = wearing?.reactions ?? {};
  const missing = STANDARD_WALK_ROLES.filter((role) => declared[role] === undefined);

  if (walksOff && missing.length > 0) {
    throw new RangeError(
      `Entity kind ${kind} leaves by the standard exit, which shows the ${missing.join(' and ')} poses of its sheet: declare them as the third argument of poseSheet`,
    );
  }
}

/**
 * Rejects a set of families that cannot be told apart at run time, with a message naming what
 * clashes: a kind, a spawn preset or a hit claimed twice, a spawn object registered under two
 * presets (a scenario finds its preset by that object).
 */
export function checkFamilies(families: readonly ActorFamily[]): void {
  const sheets = sheetsOf(families);
  const kinds = new Set<EntityKind>();
  const presets = new Map<string, ActorSpawn>();
  const presetOfSpawn = new Map<ActorSpawn, string>();
  const hits = new Set<InteractionId>();
  const declared = new Map<string, string>();
  const cues = new Set<string>();
  const instruments = new Set<string>();

  for (const family of families) {
    checkDeclaredNames(family, declared);
    checkSounds(family, cues, instruments);
  }

  const impacts = knownNamesOf(families).impacts;

  for (const { kinds: own, spawns, hits: ownHits = {}, pictures = {} } of families) {
    checkPictures(own, pictures);

    for (const [kind, entry] of Object.entries(own)) {
      if (kinds.has(kind)) {
        throw new RangeError(`Entity kind ${kind} is registered by two families`);
      }

      checkOwnSheet(kind, entry);
      checkStandardExit(kind, entry, sheets);

      kinds.add(kind);
    }

    for (const [preset, spawn] of Object.entries(spawns)) {
      const other = presetOfSpawn.get(spawn);

      if (presets.has(preset)) {
        throw new RangeError(`Spawn preset ${preset} is registered by two families`);
      }

      if (other !== undefined) {
        throw new RangeError(
          `One spawn object is registered as presets ${other} and ${preset}; give each preset its own, as a scenario finds the preset by the object`,
        );
      }

      presets.set(preset, spawn);
      presetOfSpawn.set(spawn, preset);
    }

    for (const [hit, { impact }] of Object.entries(ownHits)) {
      if (hits.has(hit)) {
        throw new RangeError(`Hit ${hit} is registered by two families`);
      }

      if (!impacts.has(impact)) {
        throw new RangeError(
          `Hit ${hit} of the family of ${kindsOf(own)} asks for the impact '${impact}', which is not an Impact and which no family declares in names.impacts`,
        );
      }

      hits.add(hit);
    }
  }
}

/** The cues and instruments every family brings, together. */
export function soundsOf(families: readonly ActorFamily[]): {
  readonly cues: Readonly<Record<string, FamilyCue>>;
  readonly instruments: ScoreInstruments;
} {
  return {
    cues: Object.assign({}, ...families.map(({ sounds }) => sounds?.cues)) as Record<
      string,
      FamilyCue
    >,
    instruments: Object.assign(
      {},
      ...families.map(({ sounds }) => sounds?.instruments),
    ) as ScoreInstruments,
  };
}

/** A family's cue is not a shipped cue or another family's, and is placed like a shipped one. */
function checkSounds(
  { kinds, sounds }: ActorFamily,
  cues: Set<string>,
  instruments: Set<string>,
): void {
  const shipped = new Set<string>(Object.values(SoundCueId));

  for (const [name, { score, like }] of Object.entries(sounds?.cues ?? {})) {
    if (shipped.has(name) || cues.has(name)) {
      throw new RangeError(
        `The family of ${kindsOf(kinds)} brings the cue '${name}', which is already ${shipped.has(name) ? 'a shipped cue' : "another family's"}`,
      );
    }

    if (score.name !== name) {
      throw new RangeError(
        `The cue '${name}' of the family of ${kindsOf(kinds)} holds the score of '${score.name}'`,
      );
    }

    if (!(like in CUE_PRIORITIES)) {
      throw new RangeError(
        `The cue '${name}' is placed like '${like}', which is not a shipped cue`,
      );
    }

    cues.add(name);
  }

  for (const name of Object.keys(sounds?.instruments ?? {})) {
    if (name in SCORE_INSTRUMENTS || instruments.has(name)) {
      throw new RangeError(
        `The family of ${kindsOf(kinds)} brings the instrument '${name}', which is already taken`,
      );
    }

    instruments.add(name);
  }
}

/** The kinds of a family, for a message that names it. */
function kindsOf(kinds: Readonly<Record<EntityKind, ActorKind>>): string {
  return Object.keys(kinds).join(', ');
}

/** A name a family declares is not a shipped one and not another family's. */
function checkDeclaredNames(
  { kinds, names = {} }: ActorFamily,
  declared: Map<string, string>,
): void {
  for (const group of ['impacts', 'signals', 'behaviors'] as const) {
    for (const name of names[group] ?? []) {
      const key = `${group}:${name}`;

      if (SHIPPED_NAMES[group].has(name) || declared.has(key)) {
        throw new RangeError(
          `The family of ${kindsOf(kinds)} declares the ${group.slice(0, -1)} '${name}', which is already ${SHIPPED_NAMES[group].has(name) ? 'a shipped name' : 'declared by another family'}`,
        );
      }

      declared.set(key, name);
    }
  }
}

/** A kind wears a sheet or brings one. */
function checkOwnSheet(kind: EntityKind, { poses, sheet }: ActorKind): void {
  if (poses !== undefined && sheet !== undefined) {
    throw new RangeError(
      `Entity kind ${kind} brings its own sheet and also wears the sheet of kind ${sheet}: choose one`,
    );
  }
}

/**
 * The pictures a family brings are exactly the ones its own sheets name: a pose whose picture is
 * missing, a picture no pose names, and a name a shipped picture already has are errors that say
 * which sheet and which file.
 */
function checkPictures(
  kinds: Readonly<Record<EntityKind, ActorKind>>,
  pictures: Readonly<Record<string, IndexedBitmap>>,
): void {
  const named = new Map<string, string>();

  for (const { poses } of Object.values(kinds)) {
    for (const { image } of Object.values<{ image: string | undefined }>(poses?.poses ?? {})) {
      if (image !== undefined) {
        named.set(image, poses?.folder ?? '');
      }
    }
  }

  for (const [image, folder] of named) {
    if (!(image in pictures)) {
      throw new RangeError(
        `Family sheet "${folder}" names the picture ${image}, which the family does not bring`,
      );
    }
  }

  for (const image of Object.keys(pictures)) {
    if (!named.has(image)) {
      throw new RangeError(
        `The family brings the picture ${image}, which no pose of its sheets names`,
      );
    }

    if (spriteFiles.includes(image)) {
      throw new RangeError(`The family's picture ${image} has the name of a shipped picture`);
    }
  }
}

/**
 * The pose sheet of every kind of `families`, by kind, and which kind each pose belongs to: the
 * shipped sheets (the same objects as ever) and the sheets the families' kinds bring.
 */
export function sheetsOf(families: readonly ActorFamily[]): ActorSheets {
  const brought = families.flatMap(({ kinds }) =>
    Object.entries(kinds).flatMap(([kind, { poses }]) =>
      poses === undefined ? [] : [[kind, poses] as const],
    ),
  );

  if (brought.length === 0) {
    return SHIPPED_SHEETS;
  }

  const poses: Record<EntityKind, PoseSheet<string>> = {
    ...actorPoses,
    ...Object.fromEntries(brought),
  };

  return {
    poses,
    sheetOfPose: new Map(
      Object.entries(poses).flatMap(([kind, sheet]) =>
        Object.values(sheet.poses).map((pose) => [pose, kind] as const),
      ),
    ),
  };
}

/** The role of every kind of `families`, by kind. */
export function rolesOf(
  families: readonly ActorFamily[],
): Readonly<Record<EntityKind, EntityRoleDefinition>> {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(
        ([kind, { artwork, sheet }]) => [kind, { artwork, sheet: sheet ?? kind }] as const,
      ),
    ),
  );
}

/** Every spawn preset of `families`, by preset name. */
export function spawnsOf(families: readonly ActorFamily[]): Readonly<Record<string, ActorSpawn>> {
  return families.reduce<Record<string, ActorSpawn>>(
    (all, { spawns }) => Object.assign(all, spawns),
    {},
  );
}

/** Every hit of `families` as the geometry code reads it, by name. */
export function interactionsOf(
  families: readonly ActorFamily[],
): Readonly<Record<InteractionId, InteractionDefinition>> {
  return interactionTable(
    families.reduce<Record<InteractionId, HitDefinition>>(
      (all, { hits }) => Object.assign(all, hits),
      {},
    ),
  );
}
