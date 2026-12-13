import { SpawnBehavior } from '../game/actors/action.js';
import { SpawnPreset } from '../game/entities/spawn_presets.js';
import { DEFAULT_LEVEL_PALETTE } from '../game/levels/appearance.js';
import type { EncounterScene, LevelDefinition, StreetLandmark } from '../game/levels/level.js';
import type { ScriptSequence } from '../game/scripting.js';

export const firstStreet = {
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  backgroundLayout: 0,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type FirstStreetEntry = 'opening' | 'second-encounter';

const cast = {
  leftFacingMafioso: SpawnPreset.MafiosoA,
  rightFacingMafioso: SpawnPreset.MafiosoB,
  leftFacingGranny: SpawnPreset.GrannyA,
  rightFacingGranny: SpawnPreset.GrannyB,
  bulldog: SpawnPreset.Bulldog,
} as const;

// The opening fills 40 world columns. Each following column brings eight more street pixels into view.
const landmarks = {
  reinforcements: { name: 'Mafioso reinforcement', afterWorldColumn: 50 },
  grannyPair: { name: 'Granny and mafioso', afterWorldColumn: 60 },
  patrol: { name: 'Mafioso patrol', afterWorldColumn: 70 },
  checkpointFight: { name: 'Checkpoint fight', afterWorldColumn: 80 },
  returningPatrol: { name: 'Second patrol', afterWorldColumn: 90 },
  finalWave: { name: 'Bulldog wave', afterWorldColumn: 100 },
} as const satisfies Record<string, StreetLandmark>;

function* opening(scene: EncounterScene): ScriptSequence<boolean> {
  yield scene.spawn(cast.leftFacingMafioso, 'First opponent');
  yield scene.waitPast(landmarks.reinforcements);
  yield scene.spawn(cast.leftFacingMafioso, 'Reinforcement');
  yield scene.waitPast(landmarks.grannyPair);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'Mafioso with granny');
  yield scene.spawn(cast.leftFacingGranny, 'Granny');
  yield scene.waitPast(landmarks.patrol);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'Patrol', SpawnBehavior.Patrol);
  yield scene.waitPast(landmarks.checkpointFight);

  scene.pauseScrolling();
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'Checkpoint guard', SpawnBehavior.FastApproach);
  yield scene.waitForEnemies(cast.leftFacingMafioso, 'Clear the checkpoint');
  scene.resumeAtNextCheckpoint();
}

export function* playFirstStreet(
  scene: EncounterScene,
  entry: FirstStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the first street');

  if (entry === 'opening') {
    yield* opening(scene);
  }

  yield scene.spawn(cast.leftFacingMafioso, 'First opponent after checkpoint');
  yield scene.waitPast(landmarks.returningPatrol);
  yield scene.spawn(cast.rightFacingMafioso, 'Returning patrol', SpawnBehavior.Patrol);
  yield scene.waitPast(landmarks.finalWave);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.rightFacingGranny, 'Granny with bulldog');
  yield scene.spawn(cast.leftFacingMafioso, 'Mafioso with bulldog');
  yield scene.spawn(cast.bulldog, 'Bulldog');
  yield scene.waitForEnemies(cast.bulldog, 'Clear the bulldog');
  yield scene.spawn(cast.leftFacingMafioso, 'Last opponent', SpawnBehavior.SlowApproach);
}
