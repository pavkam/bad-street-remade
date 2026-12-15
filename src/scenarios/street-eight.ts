import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** The progression visits variant 8 after variant 9, as the original stage order does. */
export const eighthStreet = {
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  backgroundLayout: 2,
  colors: GREEN_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type EighthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  bulldogAmbush: { name: 'Bulldog ambush', at: percent(31.61) },
  grannyAndRepeatedMafiosi: { name: 'Granny and repeated mafiosi', at: percent(37.36) },
  karateFight: { name: 'Karate fight', at: percent(45.98) },
  repeatedMafioso: { name: 'Repeated mafioso', at: percent(68.97) },
  karatePairFight: { name: 'Karate pair fight', at: percent(80.46) },
  karateTrio: { name: 'Karate trio', at: percent(94.83) },
} as const satisfies Record<string, StreetLandmark>;

export function* playEighthStreet(
  scene: EncounterScene,
  entry: EighthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the eighth street');

  if (entry === 'opening') {
    yield scene.spawn(karateGuy, 'Opening karate guy');
    yield scene.spawn(mafioso, 'Margin mafioso', {
      from: 'right',
      behavior: SpawnBehavior.MarginApproach,
    });
    yield scene.waitPast(landmarks.bulldogAmbush);
    scene.triggerEnemyTimeouts(mafioso, { from: 'right' });
    yield scene.spawn(bulldog, 'Bulldog ambush');
    yield scene.waitPast(landmarks.grannyAndRepeatedMafiosi);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Granny', { from: 'left' });
    do {
      yield scene.spawn(mafioso, 'Repeated mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.RepeatedApproach,
      });
    } while (yield scene.repeatThrough(landmarks.karateFight));

    scene.pauseScrolling();
    yield scene.spawn(karateGuy, 'Checkpoint karate guy', { behavior: SpawnBehavior.Patrol });
    // Grannies keep arriving for as long as the karate guy is alive.
    do {
      yield scene.spawn(granny, 'Granny reinforcement', { from: 'right' });
    } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

    scene.triggerEnemyTimeouts();
    scene.resumeAtNextCheckpoint();
  }

  if (entry !== 'final-encounter') {
    do {
      yield scene.spawn(karateGuy, 'Karate guy wave');
    } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Repeated mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    do {
      yield scene.spawn(karateGuy, 'Second karate guy wave');
    } while (yield scene.repeatThrough(landmarks.karatePairFight));

    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(karateGuy, 'Patrolling karate guard', { behavior: SpawnBehavior.Patrol });
    yield scene.spawn(karateGuy, 'Second karate guard');
    yield scene.waitForEnemies(karateGuy, 'Clear the karate guys');
    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(scalper, 'Final scalper');
  do {
    yield scene.spawn(mafioso, 'Repeated mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
  } while (yield scene.repeatThrough(landmarks.karateTrio));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(karateGuy, 'First patrolling karate guy', { behavior: SpawnBehavior.Patrol });
  yield scene.spawn(karateGuy, 'Second patrolling karate guy', { behavior: SpawnBehavior.Patrol });
  yield scene.spawn(karateGuy, 'Third patrolling karate guy', { behavior: SpawnBehavior.Patrol });
}
