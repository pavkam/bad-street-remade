import { cast } from './cast.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** Variant 9 is visited before variant 8 and hands over to it, as the original stage order does. */
export const ninthStreet = {
  id: 9,
  nextId: 8,
  timeLimitSeconds: 150,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: true,
  backgroundLayout: 3,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type NinthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  karateAndGranny: { name: 'Karate guy and granny', at: percent(23.31) },
  patrollingKarateGuy: { name: 'Patrolling karate guy', at: percent(27.54) },
  karateAndMafioso: { name: 'Karate guy and mafioso', at: percent(33.9) },
  gorillaFight: { name: 'Gorilla fight', at: percent(42.8) },
  scalperAndMafioso: { name: 'Scalper and mafioso', at: percent(74.15) },
  fattyFight: { name: 'Fatty fight', at: percent(82.2) },
  closingKarateGuy: { name: 'Closing karate guy', at: percent(99.15) },
} as const satisfies Record<string, StreetLandmark>;

export function* playNinthStreet(
  scene: EncounterScene,
  entry: NinthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the ninth street');

  if (entry === 'opening') {
    yield scene.spawn(cast.gorilla, 'Opening gorilla');
    yield scene.spawn(cast.gorilla, 'Patrolling gorilla', SpawnBehavior.Patrol);
    yield scene.waitPast(landmarks.karateAndGranny);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.karateGuy, 'Karate guy');
    yield scene.spawn(cast.leftFacingGranny, 'Granny');
    yield scene.waitPast(landmarks.patrollingKarateGuy);
    scene.triggerEnemyTimeouts(cast.leftFacingGranny);
    yield scene.spawn(cast.karateGuy, 'Patrolling karate guy', SpawnBehavior.Patrol);
    yield scene.waitPast(landmarks.karateAndMafioso);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.karateGuy, 'Second patrolling karate guy', SpawnBehavior.Patrol);
    yield scene.spawn(cast.leftFacingMafioso, 'Repeated mafioso', SpawnBehavior.RepeatedApproach);
    yield scene.waitPast(landmarks.gorillaFight);
    // Unlike most fights, nothing is timed out when scrolling pauses.
    scene.pauseScrolling();
    yield scene.spawn(cast.gorilla, 'Checkpoint gorilla', SpawnBehavior.Patrol);
    // Patrolling karate guys keep arriving for as long as the gorilla is alive.
    do {
      yield scene.spawn(cast.karateGuy, 'Reinforcing karate guy', SpawnBehavior.Patrol);
    } while (yield scene.repeatWhileEnemiesRemain(cast.gorilla, 'Gorilla reinforcements'));

    // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
    scene.resumeScrolling();
    scene.triggerEnemyTimeouts();
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(cast.karateGuy, 'Checkpoint karate guy', SpawnBehavior.Patrol);
    do {
      yield scene.spawn(cast.gorilla, 'Gorilla wave', SpawnBehavior.Patrol);
    } while (yield scene.repeatThrough(landmarks.scalperAndMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.scalper, 'Scalper');
    yield scene.spawn(cast.leftFacingMafioso, 'Repeated mafioso', SpawnBehavior.RepeatedApproach);
    yield scene.waitPast(landmarks.fattyFight);
    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(cast.fatty, 'First checkpoint fatty');
    yield scene.spawn(cast.fatty, 'Second checkpoint fatty');
    yield scene.spawn(cast.gorilla, 'Checkpoint gorilla', SpawnBehavior.Patrol);
    // The fatties' wait is reissued for as long as the gorilla survives them.
    do {
      yield scene.waitForEnemies(cast.fatty, 'Clear the fatties');
    } while (yield scene.repeatWhileEnemiesRemain(cast.gorilla, 'Gorilla reinforcements'));

    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(cast.leftFacingMafioso, 'Final margin mafioso', SpawnBehavior.MarginApproach);
  yield scene.spawn(cast.rightFacingGranny, 'Final granny');
  yield scene.spawn(cast.bulldog, 'Final bulldog');
  yield scene.spawn(cast.scalper, 'Final scalper');
  do {
    yield scene.spawn(cast.karateGuy, 'Patrolling karate wave', SpawnBehavior.Patrol);
  } while (yield scene.repeatThrough(landmarks.closingKarateGuy));

  yield scene.spawn(cast.karateGuy, 'Closing karate guy', SpawnBehavior.Patrol);
  yield scene.spawn(cast.fatty, 'Closing fatty');
  yield scene.spawn(cast.leftFacingMafioso, 'Closing margin mafioso', SpawnBehavior.MarginApproach);
}
