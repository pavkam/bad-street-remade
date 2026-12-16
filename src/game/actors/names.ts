import { ActorSignal, Impact, SpawnBehavior } from './action.js';

/**
 * The names a family brings beside the shipped ones (`Impact`, `ActorSignal`, `SpawnBehavior`). Those
 * are plain strings in the types, so the game checks them when it is built and as they are used:
 * a name that is neither shipped nor declared by a family stops with a message that names it.
 */
export interface FamilyNames {
  /** Impacts the family's hits ask for and its actors answer in `impactResponse`. */
  readonly impacts?: readonly string[];
  /** Signals the family's actors send with `broadcast` and answer in `signalResponse`. */
  readonly signals?: readonly string[];
  /** Ways of entering (`LinkedSpawn.behavior`) the family's `initialBehavior` reads. */
  readonly behaviors?: readonly string[];
}

/** Every name in use in a game: the shipped ones and the families'. */
export interface KnownNames {
  readonly impacts: ReadonlySet<string>;
  readonly signals: ReadonlySet<string>;
  readonly behaviors: ReadonlySet<string>;
}

export const SHIPPED_NAMES: KnownNames = {
  impacts: new Set<string>(Object.values(Impact)),
  signals: new Set<string>(Object.values(ActorSignal)),
  behaviors: new Set<string>(Object.values(SpawnBehavior)),
};

/** The shipped names and those the families declare. */
export function knownNamesOf(families: readonly { readonly names?: FamilyNames }[]): KnownNames {
  const joined = (kind: keyof FamilyNames): ReadonlySet<string> =>
    new Set([...SHIPPED_NAMES[kind], ...families.flatMap(({ names }) => names?.[kind] ?? [])]);

  return { impacts: joined('impacts'), signals: joined('signals'), behaviors: joined('behaviors') };
}
