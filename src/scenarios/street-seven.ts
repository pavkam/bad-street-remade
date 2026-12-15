import { cast } from './cast.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** The progression visits variant 9 before variant 8, as the original stage order does. */
export const seventhStreet = {
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: true,
  backgroundLayout: 1,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SeventhStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  openingMafiosoWave: { name: 'Opening mafioso wave', at: percent(40.54) },
  gorillaFight: { name: 'Gorilla fight', at: percent(68.92) },
  secondMafiosoWave: { name: 'Second mafioso wave', at: percent(81.08) },
  closingGorilla: { name: 'Closing gorilla', at: percent(97.3) },
} as const satisfies Record<string, StreetLandmark>;

export function* playSeventhStreet(
  scene: EncounterScene,
  entry: SeventhStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the seventh street');

  if (entry === 'opening') {
    yield scene.spawn(cast.leftFacingGranny, 'Opening granny');
    yield scene.spawn(cast.rightFacingGranny, 'Second opening granny');
    yield scene.waitPast(landmarks.openingMafiosoWave);
    scene.triggerEnemyTimeouts();
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
    } while (yield scene.repeatThrough(landmarks.gorillaFight));

    scene.pauseScrolling();
    yield scene.spawn(cast.gorilla, 'Checkpoint gorilla', SpawnBehavior.Patrol);
    // Mafiosi keep arriving for as long as the gorilla is alive.
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso', SpawnBehavior.MarginApproach);
    } while (yield scene.repeatWhileEnemiesRemain(cast.gorilla, 'Gorilla reinforcements'));

    scene.triggerEnemyTimeouts();
    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(cast.scalper, 'Checkpoint scalper');
  yield scene.spawn(cast.leftFacingGranny, 'Checkpoint granny');
  yield scene.waitPast(landmarks.secondMafiosoWave);
  scene.triggerEnemyTimeouts();
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
  } while (yield scene.repeatThrough(landmarks.closingGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.gorilla, 'Closing gorilla', SpawnBehavior.Patrol);
  yield scene.spawn(cast.fatty, 'Closing fatty');
  yield scene.spawn(cast.rightFacingGranny, 'Closing granny');
}
