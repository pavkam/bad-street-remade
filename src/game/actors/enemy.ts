import type { IndexedBitmap } from '../../resources.js';
import type { BuiltSounds, FamilyCue } from '../audio/cue-book.js';
import type { SoundCueId } from '../audio/sound-cues.js';
import { requiredNamed } from '../encoding.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EntryPosition,
  type EntrySide,
} from '../entities/entry.js';
import { ActorSize } from '../entities/street-room.js';
import type { ActorInteraction } from './actor.js';
import type { ActorFamily, ActorKind } from './families.js';
import type { HitDefinition } from './interactions.js';
import type { FamilyNames } from './names.js';
import type { ActorClass } from './registry.js';
import {
  type FighterPoses,
  type Pose,
  type PoseDraft,
  type PoseSheet,
  poseSheet,
  type PoseSheetOptions,
  type ReactionRole,
} from './shared/pose-sheet.js';

/** How an enemy comes into a street from one edge: its health, and how long it waits there. */
interface Entrance {
  readonly health: number;
  /** Where it stands when it comes in, where that is not the edge of the street (a game's `start` states it). */
  readonly entry?: EntryPosition;
  /** Seconds before the street's timer sends it away, in whole steps of 0.32; none: it stays. */
  readonly timeoutSeconds?: number;
}

/** What a class is made from: its own pictures, hits and cues, each by the name it was given. */
interface EnemyParts<Poses extends string, Hits extends string, Cues extends string> {
  readonly poses: Readonly<Record<Poses, Pose>>;
  /** Pass one to `strike`. */
  readonly hits: Readonly<Record<Hits, ActorInteraction>>;
  /** Pass one to `sound`. */
  readonly sounds: Readonly<Record<Cues, SoundCueId>>;
}

/**
 * What one kind of actor is, stated once. A small enemy writes its poses here; a larger one keeps
 * them in its own `poses.ts` and hands the sheet over.
 */
interface KindDeclaration<Poses extends string, Hits extends string, Cues extends string> {
  /**
   * What it is called: its kind, the folder of its pictures (`<name>/stand` is the pose `Stand`),
   * the name of its spawn and the prefix of its cues (`<name>-thud`).
   */
  readonly name: string;
  /**
   * How much of the street it needs. An enemy that states none is an ordinary figure, one of two
   * that fit; a picture wider than its size holds is refused when the game is built (`checkFamilies`).
   * What it makes beside itself states its size.
   */
  readonly size?: ActorSize;
  /** Its poses, by name (each states only what its picture cannot tell), or a sheet built elsewhere. */
  readonly poses: Readonly<Record<Poses, PoseDraft>> | PoseSheet<Poses>;
  /** The poses of a fighter; the reactions it does not state take them. Only with poses stated here. */
  readonly fighter?: FighterPoses<NoInfer<Poses>>;
  /** The pose each reaction shows, where it is not the fighter's. Only with poses stated here. */
  readonly reactions?: Readonly<Partial<Record<ReactionRole, NoInfer<Poses>>>>;
  /** What most poses have (see `PoseSheetOptions.common`), and the resolution of its pictures. */
  readonly pictureOptions?: Pick<PoseSheetOptions, 'common' | 'artScale'>;
  readonly hits?: Readonly<Record<Hits, HitDefinition>>;
  /** Its cues, each ranked like a cue of the game; the score is `<name>-<cue>.score` in its sound folder. */
  readonly sounds?: Readonly<Record<Cues, { readonly like: SoundCueId }>>;
  /** Its class, made once its pictures are read. */
  readonly actor: (parts: EnemyParts<Poses, Hits, Cues>) => ActorClass;
}

/** An enemy: where it comes in from, with what, and what it brings besides. */
interface EnemyDeclaration<
  Poses extends string,
  Hits extends string,
  Cues extends string,
> extends KindDeclaration<Poses, Hits, Cues> {
  /** The edges of the street it comes in from; `start` is a place a game puts it (the player). */
  readonly enters: Readonly<Partial<Record<EntrySide | 'start', Entrance>>>;
  /** The kinds it makes while it fights: the blade it swings, the purse it throws. */
  readonly companions?: readonly Companion[];
  /** The impacts, signals and behaviours it brings that the game does not have. */
  readonly names?: FamilyNames;
}

/** A kind that an enemy makes: it appears at its owner. */
interface Companion {
  readonly name: string;
  readonly spawn: ActorSpawn;
  build(pictures?: Readonly<Record<string, IndexedBitmap>>, sounds?: BuiltSounds): Built;
}

/** An enemy as the game uses it. */
export interface Enemy {
  readonly name: string;
  /** How a street lets it in. */
  readonly cast: EnemyCast;
  /** The family to add to a game, with the pictures and the built sounds of its folders. */
  family(pictures?: Readonly<Record<string, IndexedBitmap>>, sounds?: BuiltSounds): ActorFamily;
}

/** What one kind adds to a family. */
interface Built {
  readonly kind: ActorKind;
  readonly hits: Readonly<Record<string, HitDefinition>>;
  readonly cues: Readonly<Record<string, FamilyCue>>;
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

/** Makes what one kind adds to a family: its class, its sheet, its hits and its cues. */
function kindOf<Poses extends string, Hits extends string, Cues extends string>(
  declaration: KindDeclaration<Poses, Hits, Cues>,
  pictures: Readonly<Record<string, IndexedBitmap>> | undefined,
  built: BuiltSounds | undefined,
): Built {
  const { name, poses } = declaration;
  const hitNames = Object.keys(declaration.hits ?? {}) as Hits[];
  const cueNames = Object.keys(declaration.sounds ?? {}) as Cues[];
  const cueOf = (cue: Cues): string => `${name}-${cue}`;
  // A sheet handed over is read statically (sheets.ts); drafts become the kind's own sheet.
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
    sounds: Object.fromEntries(cueNames.map((cue) => [cue, cueOf(cue)])) as Record<
      Cues,
      SoundCueId
    >,
  });

  return {
    kind: {
      actor,
      size: declaration.size ?? ActorSize.Ordinary,
      ...(isSheet(poses) ? {} : { poses: sheet }),
    },
    hits: declaration.hits ?? {},
    cues:
      built === undefined
        ? {}
        : Object.fromEntries(
            cueNames.map((cue) => [
              cueOf(cue),
              {
                score: requiredNamed(built.cues, cueOf(cue)),
                like: (declaration.sounds as Record<Cues, { like: SoundCueId }>)[cue].like,
              },
            ]),
          ),
  };
}

/** A kind the enemy makes where its owner stands. */
export function companion<
  const Poses extends string,
  const Hits extends string = never,
  const Cues extends string = never,
>(
  declaration: KindDeclaration<Poses, Hits, Cues> & Entrance & { readonly size: ActorSize },
): Companion {
  const { health, timeoutSeconds, entry = ENTER_AT_OWNER } = declaration;

  return {
    name: declaration.name,
    spawn: {
      role: declaration.name,
      health,
      entry,
      ...(timeoutSeconds === undefined ? {} : { timeoutSeconds }),
    },
    build: (pictures, built) => kindOf(declaration, pictures, built),
  };
}

/** The enemy of `declaration`. A name that is not one of its poses, hits or cues does not compile. */
export function enemy<
  const Poses extends string,
  const Hits extends string = never,
  const Cues extends string = never,
>(declaration: EnemyDeclaration<Poses, Hits, Cues>): Enemy {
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
        {
          role: name,
          health: entrance.health,
          entry: entryOf(side, entrance),
          ...(entrance.timeoutSeconds === undefined
            ? {}
            : { timeoutSeconds: entrance.timeoutSeconds }),
        },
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
    family: (pictures, sounds) => {
      const own = kindOf(declaration, pictures, sounds);
      const rest = companions.map((one) => [one.name, one.build(pictures, sounds)] as const);
      const all = [own, ...rest.map(([, made]) => made)];
      const cues = Object.assign({}, ...all.map(({ cues: some }) => some)) as Built['cues'];

      return {
        kinds: {
          [name]: own.kind,
          ...Object.fromEntries(rest.map(([kind, made]) => [kind, made.kind])),
        },
        spawns,
        hits: Object.assign({}, ...all.map(({ hits }) => hits)) as Record<string, HitDefinition>,
        ...(declaration.names === undefined ? {} : { names: declaration.names }),
        ...(pictures === undefined ? {} : { pictures }),
        ...(Object.keys(cues).length === 0 || sounds === undefined
          ? {}
          : { sounds: { cues, instruments: sounds.instruments } }),
      };
    },
  };
}
