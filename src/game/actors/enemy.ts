import type { IndexedBitmap } from '../../resources.js';
import type { BuiltSounds, FamilyCue } from '../audio/cue-book.js';
import type { SoundCueId } from '../audio/sound-cues.js';
import { requiredNamed } from '../encoding.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EntrySide,
} from '../entities/entry.js';
import type { ActorSize } from '../entities/street-room.js';
import type { ActorInteraction } from './actor.js';
import type { ActorFamily } from './families.js';
import type { FamilyNames } from './names.js';
import type { HitDefinition } from './interactions.js';
import type { ActorClass } from './registry.js';
import {
  type FighterPoses,
  type Pose,
  type PoseDraft,
  poseSheet,
  type PoseSheetOptions,
  type ReactionRole,
} from './shared/pose-sheet.js';

/** How an enemy comes into a street from one edge: its health, and how long it waits there. */
export interface Entrance {
  readonly health: number;
  /** Seconds before the street's timer sends it away, in whole steps of 0.32; none: it stays. */
  readonly timeoutSeconds?: number;
}

/** What an enemy's class is made from: its own pictures, hits and cues, each by the name it was given. */
export interface EnemyParts<Poses extends string, Hits extends string, Cues extends string> {
  readonly poses: Readonly<Record<Poses, Pose>>;
  /** Pass one to `strike`. */
  readonly hits: Readonly<Record<Hits, ActorInteraction>>;
  /** Pass one to `sound`. */
  readonly sounds: Readonly<Record<Cues, SoundCueId>>;
}

/** Everything one enemy is, stated once. */
export interface EnemyDeclaration<Poses extends string, Hits extends string, Cues extends string> {
  /**
   * What the enemy is called: its kind, the folder of its pictures (`<name>/stand.bmp` is the pose
   * `Stand`), the name of its spawn and the prefix of its cues (`<name>-thud`).
   */
  readonly name: string;
  readonly size: ActorSize;
  /** Its poses, by name: each states only what its picture cannot tell. */
  readonly poses: Readonly<Record<Poses, PoseDraft>>;
  /** The poses of a fighter; the reactions it does not state take them. */
  readonly fighter?: FighterPoses<NoInfer<Poses>>;
  /** The pose each reaction shows, where it is not the fighter's. */
  readonly reactions?: Readonly<Partial<Record<ReactionRole, NoInfer<Poses>>>>;
  /** What most poses have (see `PoseSheetOptions.common`), and the resolution of its pictures. */
  readonly pictureOptions?: Pick<PoseSheetOptions, 'common' | 'artScale'>;
  /** Where it comes in from, with what. */
  readonly enters: Readonly<Partial<Record<EntrySide, Entrance>>>;
  readonly hits?: Readonly<Record<Hits, HitDefinition>>;
  /** Its cues, each ranked like a cue of the game; the score is `<name>-<cue>.score` in its sound folder. */
  readonly sounds?: Readonly<Record<Cues, { readonly like: SoundCueId }>>;
  /** The impacts, signals and behaviours it brings that the game does not have. */
  readonly names?: FamilyNames;
  /** Its class, made once its pictures are read. */
  readonly actor: (parts: EnemyParts<Poses, Hits, Cues>) => ActorClass;
}

/** An enemy as the game uses it. */
export interface Enemy {
  readonly name: string;
  /** How a street lets it in. */
  readonly cast: EnemyCast;
  /** The family to add to a game, with the pictures and the built sounds of its folders. */
  family(pictures: Readonly<Record<string, IndexedBitmap>>, sounds?: BuiltSounds): ActorFamily;
}

const EDGES = {
  right: ENTER_FROM_RIGHT,
  left: ENTER_FROM_LEFT,
} as const satisfies Record<EntrySide, ActorSpawn['entry']>;

/** The enemy of `declaration`. A name that is not one of its poses, hits or cues does not compile. */
export function enemy<
  const Poses extends string,
  const Hits extends string = never,
  const Cues extends string = never,
>(declaration: EnemyDeclaration<Poses, Hits, Cues>): Enemy {
  const { name } = declaration;
  const entrances = Object.entries(declaration.enters) as [EntrySide, Entrance][];
  const spawnOf = ([side, { health, timeoutSeconds }]: [EntrySide, Entrance]): ActorSpawn => ({
    role: name,
    health,
    entry: EDGES[side],
    ...(timeoutSeconds === undefined ? {} : { timeoutSeconds }),
  });
  const presetOf = (side: EntrySide): string =>
    entrances.length === 1 ? name : `${name}-from-${side}`;
  // A street's cast holds the very spawn objects the family registers.
  const spawns = Object.fromEntries(
    entrances.map((entrance) => [presetOf(entrance[0]), spawnOf(entrance)]),
  );
  const cast: EnemyCast = {
    entries: Object.fromEntries(entrances.map(([side]) => [side, spawns[presetOf(side)]])),
  };
  const hitNames = Object.keys(declaration.hits ?? {}) as Hits[];
  const cueNames = Object.keys(declaration.sounds ?? {}) as Cues[];

  return {
    name,
    cast,
    family: (pictures, built) => {
      const sheet = poseSheet(name, declaration.poses, declaration.reactions, {
        pictures,
        ...declaration.pictureOptions,
        ...(declaration.fighter === undefined ? {} : { fighter: declaration.fighter }),
      });
      const cueOf = (cue: Cues): string => `${name}-${cue}`;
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
        kinds: { [name]: { actor, size: declaration.size, poses: sheet } },
        spawns,
        ...(declaration.hits === undefined ? {} : { hits: declaration.hits }),
        ...(declaration.names === undefined ? {} : { names: declaration.names }),
        pictures,
        ...(cueNames.length === 0 || built === undefined
          ? {}
          : {
              sounds: {
                cues: Object.fromEntries(
                  cueNames.map((cue) => [
                    cueOf(cue),
                    {
                      score: requiredNamed(built.cues, cueOf(cue)),
                      like: (declaration.sounds as Record<Cues, FamilyCue>)[cue].like,
                    },
                  ]),
                ),
                instruments: built.instruments,
              },
            }),
      };
    },
  };
}
