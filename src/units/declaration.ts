import { validateSize } from './unit-size.js';
import { validateArray, validateBoolean, validateMethods, validateObject } from '../utils.js';
import type { Hit } from './hit.js';
import {
  type Attributes,
  DEFAULT_ATTRIBUTES,
  type EnemyLines,
  type Portrait,
} from './enemies/index.js';
import type { Image } from '../rendering/index.js';
import {
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EntryPosition,
  type EntrySide,
  type UnitSpawn,
  validateEntry,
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

/** Artwork, attributes, hits and the per-arrival factory of one kind of unit. */
interface KindDeclaration<Poses extends string, Hits extends string> {
  /**
   * What it is called: its kind, the default folder of its pictures (`<name>/stand` is the pose `Stand`),
   * and the name of its spawn.
   */
  readonly name: string;
  /** The pictures its poses use, by file name or actor/file path. Shipped units use the game artwork. */
  readonly pictures?: Readonly<Record<string, Image>>;
  /** What differs from `DEFAULT_ATTRIBUTES`: its size, its health, what moves it. */
  readonly attributes?: Partial<Attributes>;
  /** Its small talk. A kind without any keeps quiet. */
  readonly lines?: EnemyLines;
  /** Its face on the status panel. The bulldog stands in for a kind without one. */
  readonly portrait?: Portrait;
  /** Its poses, by name (each states only what its picture cannot tell), or a sheet built elsewhere. */
  readonly poses: Readonly<Record<Poses, PoseDraft>> | PoseSheet<Poses>;
  /** The poses of a fighter; the reactions it does not state take them. Only with poses stated here. */
  readonly fighter?: FighterPoses<NoInfer<Poses>>;
  /** The pose each reaction shows, where it is not the fighter's. Only with poses stated here. */
  readonly reactions?: Readonly<Partial<Record<ReactionRole, NoInfer<Poses>>>>;
  /** What most poses have (see `PoseSheetOptions.common`), and the resolution of its pictures. */
  readonly pictureOptions?: Pick<PoseSheetOptions, 'common' | 'artScale'>;
  /** Other units this one needs during play, such as a thrown purse or a speech bubble. */
  readonly companions?: readonly DeclaredUnit[];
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
}

/** One definition serves as both a street entrance and the complete family it brings into play. */
export interface DeclaredUnit extends UnitFamily, EnemyCast {
  readonly name: string;
}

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
    ...(declaration.lines && { lines: declaration.lines }),
    ...(declaration.portrait && { portrait: declaration.portrait }),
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

  const spawn = {
    role,
    health,
    entry,
    ...(timeoutMilliseconds === undefined ? {} : { timeoutMilliseconds }),
  };

  validateEntry(spawn);

  return spawn;
}

function validateDeclaration<Poses extends string, Hits extends string>(
  declaration: KindDeclaration<Poses, Hits>,
): void {
  validateMethods(declaration, 'declaration', 'unit');

  const { name, poses, hits, attributes, lines, portrait } = declaration;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new TypeError('name must be a nonempty string');
  }

  validateObject(poses, 'poses');

  if (hits !== undefined) {
    validateObject(hits, 'hits');
  }

  if (lines !== undefined) {
    validateObject(lines, 'lines');

    for (const words of Object.values(lines)) {
      validateArray(words, 'lines');
    }
  }

  if (portrait !== undefined) {
    validateObject(portrait, 'portrait');
    validateObject(portrait.rest, 'portrait.rest');
    validateObject(portrait.idle, 'portrait.idle');
    validateObject(portrait.dazed, 'portrait.dazed');
  }

  if (attributes !== undefined) {
    validateObject(attributes, 'attributes');
    const { size, tooHeavyToLift, unanswered, headOutOfReach, bystander, alarming } = attributes;

    if (size !== undefined) {
      validateSize(size);
    }

    if (tooHeavyToLift !== undefined) {
      validateBoolean(tooHeavyToLift, 'tooHeavyToLift');
    }

    if (headOutOfReach !== undefined) {
      validateBoolean(headOutOfReach, 'headOutOfReach');
    }

    if (bystander !== undefined) {
      validateBoolean(bystander, 'bystander');
    }

    if (alarming !== undefined) {
      validateBoolean(alarming, 'alarming');
    }

    if (unanswered !== undefined) {
      validateArray(unanswered, 'unanswered');
    }
  }
}

/** A kind the enemy makes where its owner stands. It states its size: none of them is an ordinary figure. */
export function companion<const Poses extends string, const Hits extends string = never>(
  declaration: KindDeclaration<Poses, Hits> & {
    readonly attributes: Partial<Attributes> & Pick<Attributes, 'size'>;
    /** Where it appears, where that is not its owner's place. */
    readonly entry?: EntryPosition;
  },
): DeclaredUnit {
  validateObject(declaration, 'declaration');
  validateObject(declaration.attributes, 'declaration.attributes');
  validateSize(declaration.attributes.size);

  return unit({
    ...declaration,
    enters: { start: { entry: declaration.entry ?? ENTER_AT_OWNER } },
  });
}

/** The enemy of `declaration`: it comes in from an edge of the street. */
export function enemy<const Poses extends string, const Hits extends string = never>(
  declaration: UnitDeclaration<Poses, EntrySide, Hits>,
): DeclaredUnit {
  return unit(declaration);
}

/** The unit of `declaration`. A name that is not one of its poses does not compile. */
export function unit<const Poses extends string, const Hits extends string = never>(
  declaration: UnitDeclaration<Poses, EntrySide | 'start', Hits>,
): DeclaredUnit {
  validateDeclaration(declaration);
  validateObject(declaration.enters, 'enters');

  const { name, pictures: artwork, companions = [] } = declaration;
  let pictures: Readonly<Record<string, Image>> | undefined;

  if (artwork !== undefined) {
    validateObject(artwork, 'artwork');

    // A unit can import its own directory or supply paths such as lurker/pebble-flying.
    pictures = Object.fromEntries(
      Object.entries(artwork).map(([file, image]) => [
        file.includes('/') ? file : `${name}/${file}`,
        image,
      ]),
    );
  }

  validateArray(companions, 'companions');

  const entrances = Object.entries(declaration.enters);
  const spawns: Record<string, UnitSpawn> = Object.create(null) as Record<string, UnitSpawn>;
  const entries: Partial<Record<EntrySide, UnitSpawn>> = {};

  if (entrances.length === 0) {
    throw new RangeError('enters must specify at least one entrance');
  }

  for (const [side, entrance] of entrances) {
    if (side !== 'start' && side !== 'left' && side !== 'right') {
      throw new RangeError(`Unknown entrance side ${side}`);
    }

    validateObject(entrance, 'entrance');

    const spawn = spawnOf(name, entryOf(side, entrance), entrance, declaration.attributes);
    const preset = entrances.length === 1 ? name : `${name}-from-${side}`;

    spawns[preset] = spawn;

    if (side !== 'start') {
      entries[side] = spawn;
    }
  }

  for (const companion of companions) {
    validateObject(companion, 'companion');

    if (companion.name === name || Object.hasOwn(spawns, companion.name)) {
      throw new RangeError(`Duplicate unit name ${companion.name}`);
    }

    validateObject(companion.kinds, 'companion.kinds');
    validateObject(companion.spawns, 'companion.spawns');
  }

  return {
    name,
    entries,
    kinds: { [name]: kindOf(declaration, pictures) },
    spawns,
    companions,
    ...(pictures === undefined ? {} : { pictures }),
  };
}
