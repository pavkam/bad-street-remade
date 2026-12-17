import { type Attributes, DEFAULT_ATTRIBUTES } from './enemies/index.js';
import type { Bitmap } from '../rendering/drawing.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EntryPosition,
  type EntrySide,
} from './entry.js';
import type { ActorInteraction } from './actor.js';
import type { ActorFamily, FamilyKind } from './families.js';
import type { HitDefinition } from './interactions.js';
import type { ActorClass } from './roster.js';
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
interface Entrance extends Partial<Pick<Attributes, 'health' | 'timeoutFrames'>> {
  /** Where it stands when it comes in, where that is not the edge of the street (a game's `start` states it). */
  readonly entry?: EntryPosition;
}

/** What a class is made from: its own pictures and hits, each by the name it was given. */
interface EnemyParts<Poses extends string, Hits extends string> {
  readonly poses: Readonly<Record<Poses, Pose>>;
  /** Pass one to `strike`. */
  readonly hits: Readonly<Record<Hits, ActorInteraction>>;
}

/**
 * What one kind of actor is, stated once. An enemy of a game writes its poses here; a
 * shipped one builds its sheet above its class, which names the poses, and hands it over.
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
  readonly hits?: Readonly<Record<Hits, HitDefinition>>;
  /** Its class, made once its pictures are read. */
  readonly actor: (parts: EnemyParts<Poses, Hits>) => ActorClass;
}

/** An enemy: where it comes in from, with what, and what it brings besides. */
interface EnemyDeclaration<Poses extends string, Hits extends string> extends KindDeclaration<
  Poses,
  Hits
> {
  /** The edges of the street it comes in from; `start` is a place a game puts it (the player). */
  readonly enters: Readonly<Partial<Record<EntrySide | 'start', Entrance>>>;
  /** The kinds it makes while it fights: the blade it swings, the purse it throws. */
  readonly companions?: readonly Companion[];
}

/** A kind that an enemy makes: it appears at its owner. */
interface Companion {
  readonly name: string;
  readonly spawn: ActorSpawn;
  build(pictures?: Readonly<Record<string, Bitmap>>): Built;
}

/** An enemy as the game uses it. */
export interface DeclaredEnemy {
  readonly name: string;
  /** How a street lets it in. */
  readonly cast: EnemyCast;
  /** The family to add to a game, with the pictures of its folder. */
  family(pictures?: Readonly<Record<string, Bitmap>>): ActorFamily;
}

/** What one kind adds to a family. */
interface Built {
  readonly kind: FamilyKind;
  readonly hits: Readonly<Record<string, HitDefinition>>;
}

/** Where an enemy comes in from an edge, unless it states its own entry. */
function entryOf(side: EntrySide | 'start', entrance: Entrance): EntryPosition {
  const entry = entrance.entry ?? (side === 'start' ? undefined : EDGES[side]);

  if (entry === undefined) {
    throw new RangeError('An enemy that starts where a game puts it states its entry');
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

/** Makes what one kind adds to a family: its class, its sheet and its hits. */
function kindOf<Poses extends string, Hits extends string>(
  declaration: KindDeclaration<Poses, Hits>,
  pictures: Readonly<Record<string, Bitmap>> | undefined,
): Built {
  const { name, poses } = declaration;
  const hitNames = Object.keys(declaration.hits ?? {}) as Hits[];
  const sheet = isSheet(poses)
    ? poses
    : poseSheet(name, poses, declaration.reactions, {
        ...(pictures === undefined ? {} : { pictures }),
        ...declaration.pictureOptions,
        ...(declaration.fighter === undefined ? {} : { fighter: declaration.fighter }),
      });
  const actor = declaration.actor({
    poses: sheet.poses,
    hits: Object.fromEntries(
      hitNames.map((hit) => [hit, { definition: hit }]),
    ) as unknown as Record<Hits, ActorInteraction>,
  });

  return {
    kind: {
      actor,
      size: declaration.attributes?.size ?? DEFAULT_ATTRIBUTES.size,
      attributes: declaration.attributes ?? {},
      poses: sheet,
    },
    hits: declaration.hits ?? {},
  };
}

/** The spawn of `role` at `entry`: what the entrance states, else its attributes, else the defaults. */
function spawnOf(
  role: string,
  entry: EntryPosition,
  entrance: Entrance,
  attributes: Partial<Attributes> = {},
): ActorSpawn {
  const { health, timeoutFrames } = { ...DEFAULT_ATTRIBUTES, ...attributes, ...entrance };

  return { role, health, entry, ...(timeoutFrames === undefined ? {} : { timeoutFrames }) };
}

/** A kind the enemy makes where its owner stands. It states its size: none of them is an ordinary figure. */
export function companion<const Poses extends string, const Hits extends string = never>(
  declaration: KindDeclaration<Poses, Hits> & {
    readonly attributes: Partial<Attributes> & Pick<Attributes, 'size'>;
    /** Where it appears, where that is not its owner's place. */
    readonly entry?: EntryPosition;
  },
): Companion {
  const { name, attributes, entry = ENTER_AT_OWNER } = declaration;

  return {
    name,
    spawn: spawnOf(name, entry, {}, attributes),
    build: (pictures) => kindOf(declaration, pictures),
  };
}

/** The enemy of `declaration`. A name that is not one of its poses or hits does not compile. */
export function enemy<const Poses extends string, const Hits extends string = never>(
  declaration: EnemyDeclaration<Poses, Hits>,
): DeclaredEnemy {
  const { name, companions = [] } = declaration;
  const entrances = Object.entries(declaration.enters) as [EntrySide | 'start', Entrance][];
  const edges = entrances.filter(([side]) => side !== 'start') as [EntrySide, Entrance][];
  const presetOf = (side: EntrySide | 'start'): string =>
    entrances.length === 1 ? name : `${name}-from-${side}`;
  // A street's cast holds the very spawn objects the family registers.
  const spawns: Record<string, ActorSpawn> = {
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
    family: (pictures) => {
      const own = kindOf(declaration, pictures);
      const rest = companions.map((one) => [one.name, one.build(pictures)] as const);
      const all = [own, ...rest.map(([, made]) => made)];

      return {
        kinds: {
          [name]: own.kind,
          ...Object.fromEntries(rest.map(([kind, made]) => [kind, made.kind])),
        },
        spawns,
        hits: Object.assign({}, ...all.map(({ hits }) => hits)) as Record<string, HitDefinition>,
        ...(pictures === undefined ? {} : { pictures }),
      };
    },
  };
}
