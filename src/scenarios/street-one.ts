import { SpawnBehavior } from '../game/actors/action.js';
import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const firstStreet = {
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  // World units (before the margin) within which enemies act on the player.
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  fastMomentum: false,
  backgroundLayout: 0,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FirstStreetEntry = 'opening' | 'second-encounter';

// The opening fills 40 world columns. Each following column brings eight more street pixels into view.
const landmarks = {
  reinforcements: { name: 'Mafioso reinforcement', at: percent(43.1) },
  grannyPair: { name: 'Granny and mafioso', at: percent(51.72) },
  patrol: { name: 'Mafioso patrol', at: percent(60.34) },
  checkpointFight: { name: 'Checkpoint fight', at: percent(68.97) },
  returningPatrol: { name: 'Second patrol', at: percent(77.59) },
  finalWave: { name: 'Bulldog wave', at: percent(86.21) },
} as const satisfies Record<string, StreetLandmark>;

function* opening(scene: EncounterScene): ScriptSequence<boolean> {
  yield scene.spawn(mafioso, 'First opponent', { from: 'right' });
  yield scene.waitPast(landmarks.reinforcements);
  yield scene.spawn(mafioso, 'Reinforcement', { from: 'right' });
  yield scene.waitPast(landmarks.grannyPair);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Mafioso with granny', { from: 'right' });
  yield scene.spawn(granny, 'Granny', { from: 'right' });
  yield scene.waitPast(landmarks.patrol);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Patrol', { from: 'right', behavior: SpawnBehavior.Patrol });
  yield scene.waitPast(landmarks.checkpointFight);

  scene.pauseScrolling();
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'Checkpoint guard', {
    from: 'right',
    behavior: SpawnBehavior.FastApproach,
  });
  yield scene.waitForEnemies(mafioso, 'Clear the checkpoint', { from: 'right' });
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

  yield scene.spawn(mafioso, 'First opponent after checkpoint', { from: 'right' });
  yield scene.waitPast(landmarks.returningPatrol);
  yield scene.spawn(mafioso, 'Returning patrol', { from: 'left', behavior: SpawnBehavior.Patrol });
  yield scene.waitPast(landmarks.finalWave);
  scene.triggerEnemyTimeouts();
  yield scene.spawn(granny, 'Granny with bulldog', { from: 'left' });
  yield scene.spawn(mafioso, 'Mafioso with bulldog', { from: 'right' });
  yield scene.spawn(bulldog, 'Bulldog');
  yield scene.waitForEnemies(bulldog, 'Clear the bulldog');
  yield scene.spawn(mafioso, 'Last opponent', {
    from: 'right',
    behavior: SpawnBehavior.SlowApproach,
  });
}
