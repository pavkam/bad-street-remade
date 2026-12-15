import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const secondStreet = {
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
  fastMomentum: false,
  backgroundLayout: 1,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SecondStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  patrolWave: { name: 'Patrol wave', at: percent(33.78) },
  rushingMafioso: { name: 'Rushing mafioso', at: percent(40.54) },
  scalperPatrol: { name: 'Scalper patrol', at: percent(47.3) },
  returningPatrol: { name: 'Returning patrol', at: percent(54.05) },
  checkpointApproach: { name: 'Checkpoint approach', at: percent(60.81) },
  gorillaFight: { name: 'Gorilla fight', at: percent(68.92) },
  crossingPair: { name: 'Crossing pair', at: percent(74.32) },
  scalperWave: { name: 'Scalper wave', at: percent(84.46) },
  lastGorilla: { name: 'Last gorilla', at: percent(94.59) },
} as const satisfies Record<string, StreetLandmark>;

export function* playSecondStreet(
  scene: EncounterScene,
  entry: SecondStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the second street');

  if (entry === 'opening') {
    yield scene.spawn(mafioso, 'First mafioso', { from: 'right' });
    yield scene.spawn(granny, 'Opening granny', { from: 'right' });
    yield scene.waitPast(landmarks.patrolWave);
    scene.triggerEnemyTimeouts();
    do {
      yield scene.spawn(mafioso, 'Patrol wave', { from: 'right', behavior: SpawnBehavior.Patrol });
    } while (yield scene.repeatThrough(landmarks.rushingMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Rushing mafioso', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitPast(landmarks.scalperPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Scalper escort', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.spawn(scalper, 'Scalper patrol', { behavior: SpawnBehavior.Patrol });
    yield scene.waitPast(landmarks.returningPatrol);
    scene.triggerEnemyTimeouts(mafioso, { from: 'right' });
    yield scene.spawn(mafioso, 'Returning patrol', {
      from: 'right',
      behavior: SpawnBehavior.Patrol,
    });
    yield scene.waitPast(landmarks.checkpointApproach);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Checkpoint approach', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitPast(landmarks.gorillaFight);
    scene.triggerEnemyTimeouts();
    yield* fightCheckpointGuard(scene, gorilla, {
      guard: 'Checkpoint gorilla',
      cleared: 'Clear the gorilla',
    });
    scene.resumeAtNextCheckpoint();
  }

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Opening rush', {
    from: 'right',
    behavior: SpawnBehavior.FastApproach,
  });
  yield scene.spawn(mafioso, 'Crossing patrol', { from: 'left', behavior: SpawnBehavior.Patrol });
  yield scene.waitPast(landmarks.crossingPair);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Returning mafioso', { from: 'left' });
  yield scene.spawn(mafioso, 'Second rush', {
    from: 'right',
    behavior: SpawnBehavior.FastApproach,
  });
  yield scene.waitPast(landmarks.scalperWave);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(scalper, 'Scalper');
  do {
    yield scene.spawn(mafioso, 'Mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
  } while (yield scene.repeatThrough(landmarks.lastGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Final rush', { from: 'right', behavior: SpawnBehavior.FastApproach });
  yield scene.spawn(gorilla, 'Last gorilla');
  yield scene.waitForEnemies(gorilla, 'Clear the gorilla');
  scene.triggerEnemyTimeouts();
}
