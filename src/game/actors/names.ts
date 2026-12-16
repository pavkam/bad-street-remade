import { ActorSignal, Impact, SpawnBehavior } from './action.js';

/**
 * The names a family brings beside the shipped ones (`Impact`, `ActorSignal`, `SpawnBehavior`). Each
 * is also added to the type (`FamilyImpacts`, `FamilySignals`, `FamilyBehaviors` in action.ts), so a
 * misspelt name does not compile; the game checks the lists when it is built (no shipped name, no
 * name twice, every hit's impact known).
 */
export interface FamilyNames {
  /** Impacts the family's hits ask for and its actors answer in `impactResponse`. */
  readonly impacts?: readonly Impact[];
  /** Signals the family's actors send with `broadcast` and answer in `signalResponse`. */
  readonly signals?: readonly ActorSignal[];
  /** Ways of entering (`LinkedSpawn.behavior`) the family's `initialBehavior` reads. */
  readonly behaviors?: readonly SpawnBehavior[];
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
