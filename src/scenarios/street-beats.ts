import { SpawnBehavior } from '../game/actors/action.js';
import type { EnemyCast } from '../game/entities/entry.js';
import type { StreetCheckpoint, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** One stretch of a street: what happens from a restart point until the next one. */
export type Stretch = (scene: EncounterScene) => ScriptSequence<boolean>;

/**
 * Plays a street from the restart point `entry`: that checkpoint's stretch, then each later one in
 * the order its scenery lists them. The street states a stretch for every checkpoint it lists (the
 * type is its entry union), so a start without one, or a stretch for a checkpoint the street does
 * not list, is an error, not a silent skip.
 */
export function* playFrom<Entry extends StreetCheckpoint>(
  scene: EncounterScene,
  entry: Entry,
  stretches: Readonly<Record<Entry, Stretch>>,
): ScriptSequence<boolean> {
  const listed = scene.definition.scenery.checkpoints.map(({ name }) => name);
  const stretched = Object.keys(stretches);

  if (listed.length !== stretched.length || !listed.every((name) => name in stretches)) {
    throw new RangeError(
      `The street lists the checkpoints ${listed.join(', ')} but has stretches for ${stretched.join(', ')}`,
    );
  }

  const offered = listed as Entry[];
  const first = offered.indexOf(entry);

  if (first < 0) {
    throw new RangeError(`The street has no stretch for the checkpoint '${entry}'`);
  }

  for (const checkpoint of offered.slice(first)) {
    yield* stretches[checkpoint](scene);
  }
}

/**
 * The camera reaches a landmark: what is left of the previous wave leaves (only `leaving`, when
 * given), and the next wave may enter in the same update.
 */
export function* arriveAt(
  scene: EncounterScene,
  landmark: StreetLandmark,
  leaving?: EnemyCast,
): ScriptSequence<boolean> {
  yield scene.waitPast(landmark);
  scene.triggerEnemyTimeouts(leaving);
}

/*
 * How enemies come onto the street, the same on every street. They name the side an enemy enters
 * from and how it then moves; an enemy without a side (a scalper, a bulldog) takes only the move.
 */
export const fromRight = { from: 'right' } as const;
export const fromLeft = { from: 'left' } as const;
/** Rushing: the fast approach. */
export const rushFromRight = { from: 'right', behavior: SpawnBehavior.FastApproach } as const;
export const rushFromLeft = { from: 'left', behavior: SpawnBehavior.FastApproach } as const;
export const patrolFromRight = { from: 'right', behavior: SpawnBehavior.Patrol } as const;
export const patrolFromLeft = { from: 'left', behavior: SpawnBehavior.Patrol } as const;
export const slowFromRight = { from: 'right', behavior: SpawnBehavior.SlowApproach } as const;
export const slowFromLeft = { from: 'left', behavior: SpawnBehavior.SlowApproach } as const;
export const marginFromRight = { from: 'right', behavior: SpawnBehavior.MarginApproach } as const;
export const repeatedFromRight = {
  from: 'right',
  behavior: SpawnBehavior.RepeatedApproach,
} as const;
export const patrolling = { behavior: SpawnBehavior.Patrol } as const;
