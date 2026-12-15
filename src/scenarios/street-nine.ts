import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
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
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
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
    yield scene.spawn(gorilla, 'Opening gorilla');
    yield scene.spawn(gorilla, 'Patrolling gorilla', { behavior: SpawnBehavior.Patrol });
    yield scene.waitPast(landmarks.karateAndGranny);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(karateGuy, 'Karate guy');
    yield scene.spawn(granny, 'Granny', { from: 'right' });
    yield scene.waitPast(landmarks.patrollingKarateGuy);
    scene.triggerEnemyTimeouts(granny, { from: 'right' });
    yield scene.spawn(karateGuy, 'Patrolling karate guy', { behavior: SpawnBehavior.Patrol });
    yield scene.waitPast(landmarks.karateAndMafioso);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(karateGuy, 'Second patrolling karate guy', {
      behavior: SpawnBehavior.Patrol,
    });
    yield scene.spawn(mafioso, 'Repeated mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    yield scene.waitPast(landmarks.gorillaFight);
    // Unlike most fights, nothing is timed out when scrolling pauses.
    scene.pauseScrolling();
    yield scene.spawn(gorilla, 'Checkpoint gorilla', { behavior: SpawnBehavior.Patrol });
    // Patrolling karate guys keep arriving for as long as the gorilla is alive.
    do {
      yield scene.spawn(karateGuy, 'Reinforcing karate guy', { behavior: SpawnBehavior.Patrol });
    } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

    // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
    scene.resumeScrolling();
    scene.triggerEnemyTimeouts();
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(karateGuy, 'Checkpoint karate guy', { behavior: SpawnBehavior.Patrol });
    do {
      yield scene.spawn(gorilla, 'Gorilla wave', { behavior: SpawnBehavior.Patrol });
    } while (yield scene.repeatThrough(landmarks.scalperAndMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(scalper, 'Scalper');
    yield scene.spawn(mafioso, 'Repeated mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    yield scene.waitPast(landmarks.fattyFight);
    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(fatty, 'First checkpoint fatty');
    yield scene.spawn(fatty, 'Second checkpoint fatty');
    yield scene.spawn(gorilla, 'Checkpoint gorilla', { behavior: SpawnBehavior.Patrol });
    // The fatties' wait is reissued for as long as the gorilla survives them.
    do {
      yield scene.waitForEnemies(fatty, 'Clear the fatties');
    } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(mafioso, 'Final margin mafioso', {
    from: 'right',
    behavior: SpawnBehavior.MarginApproach,
  });
  yield scene.spawn(granny, 'Final granny', { from: 'left' });
  yield scene.spawn(bulldog, 'Final bulldog');
  yield scene.spawn(scalper, 'Final scalper');
  do {
    yield scene.spawn(karateGuy, 'Patrolling karate wave', { behavior: SpawnBehavior.Patrol });
  } while (yield scene.repeatThrough(landmarks.closingKarateGuy));

  yield scene.spawn(karateGuy, 'Closing karate guy', { behavior: SpawnBehavior.Patrol });
  yield scene.spawn(fatty, 'Closing fatty');
  yield scene.spawn(mafioso, 'Closing margin mafioso', {
    from: 'right',
    behavior: SpawnBehavior.MarginApproach,
  });
}
