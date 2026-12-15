import { cast } from './cast.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const secondStreet = {
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  // Pixels (before the margin) within which enemies act on the player.
  // The second and third streets engage from 30 pixels.
  enemyReach: 30,
  fastMomentum: false,
  backgroundLayout: 1,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SecondStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  patrolWave: { name: 'Patrol wave', afterWorldColumn: 50 },
  rushingMafioso: { name: 'Rushing mafioso', afterWorldColumn: 60 },
  scalperPatrol: { name: 'Scalper patrol', afterWorldColumn: 70 },
  returningPatrol: { name: 'Returning patrol', afterWorldColumn: 80 },
  checkpointApproach: { name: 'Checkpoint approach', afterWorldColumn: 90 },
  gorillaFight: { name: 'Gorilla fight', afterWorldColumn: 102 },
  crossingPair: { name: 'Crossing pair', afterWorldColumn: 110 },
  scalperWave: { name: 'Scalper wave', afterWorldColumn: 125 },
  lastGorilla: { name: 'Last gorilla', afterWorldColumn: 140 },
} as const satisfies Record<string, StreetLandmark>;

export function* playSecondStreet(
  scene: EncounterScene,
  entry: SecondStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the second street');

  if (entry === 'opening') {
    yield scene.spawn(cast.leftFacingMafioso, 'First mafioso');
    yield scene.spawn(cast.leftFacingGranny, 'Opening granny');
    yield scene.waitPast(landmarks.patrolWave);
    scene.triggerEnemyTimeouts();
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Patrol wave', SpawnBehavior.Patrol);
    } while (yield scene.repeatThrough(landmarks.rushingMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Rushing mafioso', SpawnBehavior.FastApproach);
    yield scene.waitPast(landmarks.scalperPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Scalper escort', SpawnBehavior.FastApproach);
    yield scene.spawn(cast.scalper, 'Scalper patrol', SpawnBehavior.Patrol);
    yield scene.waitPast(landmarks.returningPatrol);
    scene.triggerEnemyTimeouts(cast.leftFacingMafioso);
    yield scene.spawn(cast.leftFacingMafioso, 'Returning patrol', SpawnBehavior.Patrol);
    yield scene.waitPast(landmarks.checkpointApproach);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Checkpoint approach', SpawnBehavior.FastApproach);
    yield scene.waitPast(landmarks.gorillaFight);
    scene.triggerEnemyTimeouts();
    yield* fightCheckpointGuard(scene, cast.gorilla, {
      guard: 'Checkpoint gorilla',
      cleared: 'Clear the gorilla',
    });
    scene.resumeAtNextCheckpoint();
  }

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'Opening rush', SpawnBehavior.FastApproach);
  yield scene.spawn(cast.rightFacingMafioso, 'Crossing patrol', SpawnBehavior.Patrol);
  yield scene.waitPast(landmarks.crossingPair);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.rightFacingMafioso, 'Returning mafioso');
  yield scene.spawn(cast.leftFacingMafioso, 'Second rush', SpawnBehavior.FastApproach);
  yield scene.waitPast(landmarks.scalperWave);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.scalper, 'Scalper');
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Mafioso wave', SpawnBehavior.FastApproach);
  } while (yield scene.repeatThrough(landmarks.lastGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'Final rush', SpawnBehavior.FastApproach);
  yield scene.spawn(cast.gorilla, 'Last gorilla');
  yield scene.waitForEnemies(cast.gorilla, 'Clear the gorilla');
  scene.triggerEnemyTimeouts();
}
