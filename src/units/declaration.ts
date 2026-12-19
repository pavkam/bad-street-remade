import { validateMethods, validateObject } from '../utils.js';
import type { Hit } from './hit.js';
import { type Attributes, DEFAULT_ATTRIBUTES } from './enemies/index.js';
import type { Image } from '../rendering/index.js';
import {
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EntryPosition,
  type EntrySide,
  type UnitSpawn,
} from './entry.js';
import type { FamilyKind, UnitFamily } from './families.js';
import type { UnitFactory } from './unit.js';
import {
  type FighterPoses,
  type Pose,
  type PoseDraft,
  type PoseSheet,
  poseSheet,
  type PoseSheetOptions,
  type ReactionRole,
} from './shared/pose-sheet.js';

/**
 * How an enemy comes into a street from one edge: what it has there that its attributes do not say
 * (two edges may differ in health and time).
 */
interface Entrance extends Partial<Pick<Attributes, 'health' | 'timeoutMilliseconds'>> {
  /** Where it stands when it comes in, where that is not the edge of the street (a game's `start` states it). */
  readonly entry?: EntryPosition;
}

/**
 * What one kind of unit is, stated once. An enemy of a game writes its poses here; a
 * shipped one builds its sheet alongside its moves.
 */
interface KindDeclaration<Poses extends string, Hits extends string> {
  /**
   * What it is called: its kind, the folder of its pictures (`<name>/stand` is the pose `Stand`),
   * and the name of its spawn.
   */
  readonly name: string;
  /** What differs from `DEFAULT_ATTRIBUTES`: its size, its health, what moves it. */
  readonly attributes?: Partial<Attributes>;
  /** Its poses, by name (each states only what its picture cannot tell), or a sheet built elsewhere. */
  readonly poses: Readonly<Record<Poses, PoseDraft>> | PoseSheet<Poses>;
  /** The poses of a fighter; the reactions it does not state take them. Only with poses stated here. */
  readonly fighter?: FighterPoses<NoInfer<Poses>>;
  /** The pose each reaction shows, where it is not the fighter's. Only with poses stated here. */
  readonly reactions?: Readonly<Partial<Record<ReactionRole, NoInfer<Poses>>>>;
  /** What most poses have (see `PoseSheetOptions.common`), and the resolution of its pictures. */
  readonly pictureOptions?: Pick<PoseSheetOptions, 'common' | 'artScale'>;
  /** Named hits shared by every instance of this kind. */
  readonly hits?: Readonly<Record<Hits, Hit>>;
  /** Bind moves to the names declared above once, then build one unit per arrival. */
  readonly unit: (parts: {
    readonly poses: Readonly<Record<Poses, Pose>>;
    readonly hits: Readonly<Record<NoInfer<Hits>, Hit>>;
  }) => UnitFactory;
}

/** A unit that enters by itself: from where, with what, and what it brings besides. */
interface UnitDeclaration<
  Poses extends string,
  From extends EntrySide | 'start',
  Hits extends string,
> extends KindDeclaration<Poses, Hits> {
  /** The edges of the street it comes in from; `start` is the place a game puts it (the player). */
  readonly enters: Readonly<Partial<Record<From, Entrance>>>;
  /** The kinds it makes while it fights: the purse it throws, the bubble it shows. */
  readonly companions?: readonly Companion[];
}

/** A kind that an enemy makes: it appears at its owner. */
export interface Companion {
  readonly name: string;
  readonly spawn: UnitSpawn;
  build(pictures?: Readonly<Record<string, Image>>): FamilyKind;
}

/** A unit as the game uses it. */
export interface DeclaredUnit {
  readonly name: string;
  /** How a street lets it in. */
  readonly cast: EnemyCast;
  /** The family to add to a game, with the pictures of its folder. */
  family(pictures?: Readonly<Record<string, Image>>): UnitFamily;
}

/** An enemy as a street and a game use it. */
export type DeclaredEnemy = DeclaredUnit;

/** Where an enemy comes in from an edge, unless it states its own entry. */
function entryOf(side: EntrySide | 'start', entrance: Entrance): EntryPosition {
  const entry = entrance.entry ?? (side === 'start' ? undefined : EDGES[side]);

  if (entry === undefined) {
    throw new RangeError('A unit that starts where a game puts it states its entry');
  }

  return entry;
}

const EDGES = {
  right: ENTER_FROM_RIGHT,
  left: ENTER_FROM_LEFT,
} as const satisfies Record<EntrySide, EntryPosition>;

function isSheet<Poses extends string>(
  poses: Readonly<Record<Poses, PoseDraft>> | PoseSheet<Poses>,
): poses is PoseSheet<Poses> {
  return 'folder' in poses && 'reactions' in poses;
}

/** Makes what one kind adds to a family: its moves and its pictures. */
function kindOf<Poses extends string, Hits extends string>(
  declaration: KindDeclaration<Poses, Hits>,
  pictures: Readonly<Record<string, Image>> | undefined,
): FamilyKind {
  const { name, poses } = declaration;
  // With no hit declarations Hits is never, so no attack name can be used.
  const hits = declaration.hits ?? ({} as Record<Hits, Hit>);
  const sheet = isSheet(poses)
    ? poses
    : poseSheet(name, poses, declaration.reactions, {
        ...(pictures === undefined ? {} : { pictures }),
        ...declaration.pictureOptions,
        ...(declaration.fighter === undefined ? {} : { fighter: declaration.fighter }),
      });

  return {
    unit: declaration.unit({ poses: sheet.poses, hits }),
    ...(declaration.hits && { hits: declaration.hits }),
    size: declaration.attributes?.size ?? DEFAULT_ATTRIBUTES.size,
    attributes: declaration.attributes ?? {},
    poses: sheet,
  };
}

/** The spawn of `role` at `entry`: what the entrance states, else its attributes, else the defaults. */
function spawnOf(
  role: string,
  entry: EntryPosition,
  entrance: Entrance,
  attributes: Partial<Attributes> = {},
): UnitSpawn {
  const { health, timeoutMilliseconds } = { ...DEFAULT_ATTRIBUTES, ...attributes, ...entrance };

  return {
    role,
    health,
    entry,
    ...(timeoutMilliseconds === undefined ? {} : { timeoutMilliseconds }),
  };
}

function validateDeclaration<Poses extends string, Hits extends string>(
  declaration: KindDeclaration<Poses, Hits>,
): void {
  validateMethods(declaration, 'declaration', 'unit');

  const { name, poses, hits } = declaration;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new TypeError('name must be a nonempty string');
  }

  validateObject(poses, 'poses');

  if (hits !== undefined) {
    validateObject(hits, 'hits');
  }
}

/** A kind the enemy makes where its owner stands. It states its size: none of them is an ordinary figure. */
export function companion<const Poses extends string, const Hits extends string = never>(
  declaration: KindDeclaration<Poses, Hits> & {
    readonly attributes: Partial<Attributes> & Pick<Attributes, 'size'>;
    /** Where it appears, where that is not its owner's place. */
    readonly entry?: EntryPosition;
  },
): Companion {
  validateDeclaration(declaration);

  const { name, attributes, entry = ENTER_AT_OWNER } = declaration;

  return {
    name,
    spawn: spawnOf(name, entry, {}, attributes),
    build: (pictures) => kindOf(declaration, pictures),
  };
}

/** The enemy of `declaration`: it comes in from an edge of the street. */
export function enemy<const Poses extends string, const Hits extends string = never>(
  declaration: UnitDeclaration<Poses, EntrySide, Hits>,
): DeclaredEnemy {
  return unit(declaration);
}

/** The unit of `declaration`. A name that is not one of its poses does not compile. */
export function unit<const Poses extends string, const Hits extends string = never>(
  declaration: UnitDeclaration<Poses, EntrySide | 'start', Hits>,
): DeclaredUnit {
  validateDeclaration(declaration);
  validateObject(declaration.enters, 'enters');

  const { name, companions = [] } = declaration;
  const entrances = Object.entries(declaration.enters) as [EntrySide | 'start', Entrance][];
  const edges = entrances.filter(([side]) => side !== 'start') as [EntrySide, Entrance][];
  const presetOf = (side: EntrySide | 'start'): string =>
    entrances.length === 1 ? name : `${name}-from-${side}`;
  // A street's cast holds the very spawn objects the family registers.
  const spawns: Record<string, UnitSpawn> = {
    ...Object.fromEntries(
      entrances.map(([side, entrance]) => [
        presetOf(side),
        spawnOf(name, entryOf(side, entrance), entrance, declaration.attributes),
      ]),
    ),
    ...Object.fromEntries(companions.map((one) => [one.name, one.spawn])),
  };
  const cast: EnemyCast = {
    entries: Object.fromEntries(edges.map(([side]) => [side, spawns[presetOf(side)]])),
  };

  return {
    name,
    cast,
    family: (pictures) => ({
      kinds: {
        [name]: kindOf(declaration, pictures),
        ...Object.fromEntries(companions.map((one) => [one.name, one.build(pictures)])),
      },
      spawns,
      ...(pictures === undefined ? {} : { pictures }),
    }),
  };
}
