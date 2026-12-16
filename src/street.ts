/*
 * Everything an author of a street imports: `street()`, the type of the scene a stretch plays on,
 * and the beats that streets share. The enemies come from their own modules.
 */
import { SpawnBehavior } from './game/actors/action.js';
import type { EnemyCast } from './game/entities/entry.js';
import type { EncounterScene } from './game/streets/encounter.js';
import type { ScriptSequence } from './game/scripting.js';

export { street } from './game/streets/street.js';
export type { Street, Checkpoint, StreetStrikes } from './game/streets/street.js';
export type { EncounterScene };

/**
 * The camera reaches a landmark: what is left of the previous wave leaves (only `leaving`, when
 * given), and the next wave may enter in the same update.
 */
export function* arriveAt(
  scene: EncounterScene,
  landmark: number,
  leaving?: EnemyCast,
): ScriptSequence<boolean> {
  yield scene.waitPast(landmark);
  scene.triggerEnemyTimeouts(leaving);
}

/**
 * A checkpoint fight: the street stops scrolling, one guard steps in, and the fight lasts until
 * every enemy of the guard's kind is beaten. The caller decides what happens just before (which
 * leftovers time out) and just after (when scrolling resumes; the engine earns the checkpoint).
 */
export function* fightCheckpointGuard(
  scene: EncounterScene,
  guard: EnemyCast,
  labels: { guard: string; cleared: string },
): ScriptSequence<boolean> {
  scene.pauseScrolling();
  yield scene.spawn(guard, labels.guard);
  yield scene.waitForEnemies(guard, labels.cleared);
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
