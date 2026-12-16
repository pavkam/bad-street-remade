import { bulldog } from '../game/actors/bulldog/spawn.js';
import { GREY_STOOPS } from './sceneries.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  playFrom,
  rushFromRight,
  slowFromRight,
  type Stretch,
} from './street-beats.js';

export const firstStreet = {
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  // World units (before the margin) within which enemies act on the player.
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  fastMomentum: false,
  strikes: { family: 'combination', sweep: true },
  scenery: GREY_STOOPS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FirstStreetEntry = 'opening' | 'second-encounter';

// The opening fills 40 world columns. Each following column brings one more street column into view.
const landmarks = {
  reinforcements: { name: 'Mafioso reinforcement', at: percent(43.1) },
  grannyPair: { name: 'Granny and mafioso', at: percent(51.72) },
  patrol: { name: 'Mafioso patrol', at: percent(60.34) },
  checkpointFight: { name: 'Checkpoint fight', at: percent(68.97) },
  returningPatrol: { name: 'Second patrol', at: percent(77.59) },
  finalWave: { name: 'Bulldog wave', at: percent(86.21) },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'First opponent', fromRight);
  yield scene.waitPast(landmarks.reinforcements);
  yield scene.spawn(mafioso, 'Reinforcement', fromRight);
  yield* arriveAt(scene, landmarks.grannyPair);
  yield scene.spawn(mafioso, 'Mafioso with granny', fromRight);
  yield scene.spawn(granny, 'Granny', fromRight);
  yield* arriveAt(scene, landmarks.patrol);
  yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
  yield* arriveAt(scene, landmarks.checkpointFight);
  scene.pauseScrolling();
  yield scene.spawn(mafioso, 'Checkpoint guard', rushFromRight);
  yield scene.waitForEnemies(mafioso, 'Clear the checkpoint', fromRight);
  scene.resumeAtNextCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'First opponent after checkpoint', fromRight);
  yield scene.waitPast(landmarks.returningPatrol);
  yield scene.spawn(mafioso, 'Returning patrol', patrolFromLeft);
  yield* arriveAt(scene, landmarks.finalWave);
  yield scene.spawn(granny, 'Granny with bulldog', fromLeft);
  yield scene.spawn(mafioso, 'Mafioso with bulldog', fromRight);
  yield scene.spawn(bulldog, 'Bulldog');
  yield scene.waitForEnemies(bulldog, 'Clear the bulldog');
  yield scene.spawn(mafioso, 'Last opponent', slowFromRight);
};

export function* playFirstStreet(
  scene: EncounterScene,
  entry: FirstStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the first street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
  });
}
